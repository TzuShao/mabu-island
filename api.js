const $ = (s) => document.querySelector(s),
  IS_ADMIN = !!$("#admin"),
  storage = IS_ADMIN ? sessionStorage : localStorage,
  sessionKey = "mabu3-" + (IS_ADMIN ? "admin" : "team");
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const fmt = (n) => Number(n).toLocaleString("zh-TW"),
  time = (t) =>
    new Date(t).toLocaleTimeString("zh-TW", {
      hour12: false,
      timeZone: "Asia/Taipei",
    });
const phases = {
  not_started: "等待出發",
  running: "闖關中",
  paused: "暫停中",
  finished: "已結束",
  buffer: "發表時間",
  settle: "加分確認中",
  published: "成績公布",
};
let token = storage.getItem(sessionKey),
  state,
  me,
  myTeamId,
  offset = 0,
  serial = 0,
  toastTimer;
function toast(t) {
  const el = $("#dialog").open ? $("#inside") : $("#toast");
  el.textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.textContent = "";
  }, 4600);
}
function logout() {
  storage.removeItem(sessionKey);
  if (!IS_ADMIN) localStorage.removeItem("snapshot3");
  location.reload();
}
async function api(q) {
  const r = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify({ ...q, token }),
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    signal: AbortSignal.timeout?.(45000),
  });
  if (!r.ok) throw Error("連線失敗，請稍後再試");
  const data = await r.json();
  if (data.expired) {
    logout();
    throw Error("請重新登入");
  }
  if (!data.ok)
    throw Object.assign(Error(data.error || "請先更新 GAS 至新版"), {
      permanent: !data.retry,
    });
  return data;
}
function remaining() {
  return Math.max(
    0,
    state.timer.remainingSec -
      (state.timer.status === "running"
        ? Math.floor((Date.now() - offset) / 1000)
        : 0),
  );
}
function tick() {
  if (!state) return;
  let n = remaining(),
    p = state.timer.status;
  document
    .querySelectorAll(".clock")
    .forEach(
      (e) =>
        (e.textContent = ["running", "paused"].includes(p)
          ? [Math.floor(n / 3600), Math.floor((n % 3600) / 60), n % 60]
              .map((x) => String(x).padStart(2, "0"))
              .join(":")
          : phases[p]),
    );
}
function show(data, cached = false) {
  const prev = state;
  state = data;
  offset = cached ? Date.parse(data.serverTime) : Date.now();
  me = data.teams[0];
  myTeamId = data.teamId;
  $("#landing").hidden = true;
  $("#app").hidden = false;
  $("#sync").textContent =
    (cached ? "離線快照 " : "同步 ") + time(data.serverTime);
  if (!IS_ADMIN) {
    try {
      localStorage.setItem("snapshot3", JSON.stringify(data));
    } catch {}
    if (prev && prev.notice !== state.notice && state.notice)
      toast(state.notice);
  }
  render(prev);
  updateChat();
  tick();
}
async function refresh() {
  if (!token) return;
  let id = ++serial,
    data;
  try {
    data = await api({ action: "state" });
  } catch (e) {
    if (!state && !IS_ADMIN && localStorage.snapshot3)
      show(JSON.parse(localStorage.snapshot3), true);
    $("#sync").textContent =
      "連線中斷 " + (state ? time(state.serverTime) : "");
    if (!state) $("#error").textContent = e.message;
    return;
  }
  if (id === serial && token) show(data);
}
function modal(html) {
  if (!IS_ADMIN) stopScan();
  $("#panel").innerHTML = html;
  $("#inside").textContent = "";
  if (!$("#dialog").open) $("#dialog").showModal();
  $("#dialog").scrollTop = 0;
}
function closePanel() {
  $("#dialog").close();
}
function boot() {
  $("#login").onsubmit = async (e) => {
    e.preventDefault();
    const b = $("#login button");
    b.disabled = true;
    $("#error").textContent = "正在確認…";
    try {
      const r = await api({
        action: "login",
        role: IS_ADMIN ? "admin" : "player",
        code: $("#code").value.trim(),
      });
      if (!r.token) throw Error("請更新 GAS");
      storage.setItem(sessionKey, (token = r.token));
      $("#code").value = "";
      if (!IS_ADMIN) localStorage.removeItem("snapshot3");
      $("#error").textContent = "";
      await refresh();
    } catch (err) {
      $("#error").textContent = err.message;
    } finally {
      b.disabled = false;
    }
  };
  $("#dialog").onclick = (e) => {
    if (e.target === $("#dialog")) closePanel();
  };
  window.addEventListener("online", refresh);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  setInterval(tick, 1000);
  if (!IS_ADMIN && token && localStorage.snapshot3 && !navigator.onLine)
    show(JSON.parse(localStorage.snapshot3), true);

  async function poll() {
    try {
      if (!document.hidden) await refresh();
    } finally {
      setTimeout(
        poll,
        $("#thread") && $("#dialog").open ? 5000 : IS_ADMIN ? 10000 : 12000,
      );
    }
  }
  poll();
  if ("serviceWorker" in navigator && location.protocol === "https:")
    navigator.serviceWorker.register("./sw.js").catch(() => {});
}
