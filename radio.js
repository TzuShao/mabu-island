let channel = "",
  threadKey = "";
const threadMessages = (id) =>
  (state.messages || []).filter((x) => x.team === id);
const readKey = (id) => "read-" + state.epoch + "-" + IS_ADMIN + "-" + id;
function unread(id) {
  const item = threadMessages(id).at(-1);
  return (
    item &&
    item.event === (IS_ADMIN ? "call" : "reply") &&
    localStorage.getItem(readKey(id)) !== String(item.timestamp)
  );
}
function openChat(id) {
  if (!state.messages)
    return modal(
      "<h2>阿凡達通訊</h2><p>等待後端更新。需要協助請先聯絡隊輔或關主。</p>",
    );
  const active = state.teams.filter((t) => t.activatedAt);
  channel = IS_ADMIN
    ? id || active.find((t) => unread(t.id))?.id || active[0]?.id
    : myTeamId;
  const adminTop = `<button onclick="notice()">編輯全體公告</button><div class="chips" id="channels"></div>`;
  const quick = `<div class="chips"><button onclick="prefill(this)">需要指路</button><button onclick="prefill(this)">打卡有問題</button><button onclick="prefill(this)">請到現場協助</button></div>`;
  modal(
    `<h2>${IS_ADMIN ? "阿凡達通訊" : "呼叫阿凡達"}</h2><div class="warning" id="broadcast"></div>${IS_ADMIN ? adminTop : "<p>訊息只傳給總關主。緊急狀況請直接找隊輔，別等回覆。</p>"}${channel ? '<div id="thread" aria-live="polite"></div>' + (IS_ADMIN ? "" : quick) + '<textarea id="chatInput" maxlength="240" aria-label="訊息" placeholder="請寫下位置與情況"></textarea><button id="chatSend" class="wide primary" onclick="sendChat()">送出訊息</button>' : "<p>目前沒有已啟用的小隊。</p>"}`,
  );
  threadKey = "";
  updateChat();
  refresh();
}
function prefill(button) {
  $("#chatInput").value = button.textContent + "，我們在";
  $("#chatInput").focus();
}
function updateChat() {
  if (!state) return;
  if ($("#dialog").open && $("#broadcast"))
    $("#broadcast").textContent = "全體公告 · " + (state.notice || "尚無公告");
  if ($("#dialog").open && $("#thread")) {
    const list = threadMessages(channel),
      last = list.at(-1);
    if (last) localStorage.setItem(readKey(channel), String(last.timestamp));
    if (IS_ADMIN)
      $("#channels").innerHTML = state.teams
        .filter((t) => t.activatedAt)
        .map(
          (t) =>
            `<button class="${channel === t.id ? "active" : ""}" onclick="openChat('${t.id}')">${esc(t.name)}${unread(t.id) ? " ●" : ""}</button>`,
        )
        .join("");
    const key = channel + list.length + last?.timestamp;
    if (threadKey !== key) {
      threadKey = key;
      $("#thread").innerHTML =
        list
          .slice(-40)
          .map(
            (m) =>
              `<div class="bubble ${m.event === (IS_ADMIN ? "reply" : "call") ? "own" : ""}"><small>${m.event === "reply" ? "阿凡達" : esc(state.teams.find((t) => t.id === channel)?.name)}　${time(m.timestamp)}</small><br>${esc(m.detail)}</div>`,
          )
          .join("") ||
        "<small>尚無訊息。需連線，開啟對話時約每 5 秒更新。</small>";
      $("#thread").scrollTop = $("#thread").scrollHeight;
    }
  }
  const count = state.teams.filter((t) => unread(t.id)).length;
  for (const b of document.querySelectorAll("#inbox,.chatShortcut")) {
    b.classList.toggle("hasUnread", !!count);
    b.textContent =
      (IS_ADMIN ? "阿凡達通訊" : "呼叫阿凡達") + (count ? " ● " + count : "");
  }
}
async function sendChat() {
  const input = $("#chatInput"),
    b = $("#chatSend"),
    text = input.value.trim();
  if (!text) return toast("請先輸入訊息");
  b.disabled = true;
  b.textContent = "傳送中…";
  try {
    await api({ action: "chat", teamId: channel, text });
    input.value = "";
    await refresh();
    toast("訊息已送達伺服器");
  } catch (e) {
    toast("未確認送達，請查看對話。" + e.message);
  } finally {
    b.disabled = false;
    b.textContent = "送出訊息";
  }
}
