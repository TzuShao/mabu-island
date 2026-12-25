const sections = [
  "活動總覽",
  "任務審核",
  "隊伍管理",
  "關卡管理",
  "照片中心",
  "計分紀錄",
  "活動設定",
];
const names = {
  duration: "設定總分鐘數",
  broadcast: "小隊公告",
  branches: "調整隱藏支線",
  start: "開始",
  pause: "暫停",
  resume: "繼續",
  finish: "結束闖關",
  buffer: "開放發表",
  publish: "公布成績",
  reset: "重置活動",
  notice: "公告",
  rain: "雨備",
  closed: "關卡調整",
  trail: "步道登記",
  review: "評分",
  redo: "補交",
  penalty: "扣分",
  undo: "撤銷扣分",
};
let page = 0,
  groups = [],
  filterTeam = "",
  filterStation = "",
  filterStatus = "pending",
  busy = false,
  revision = 0;
const team = (id) => state.teams.find((t) => t.id === id),
  station = (id) =>
    id === "hub"
      ? { id, name: "鏡面池" }
      : state.stations.find((s) => s.id === id),
  group = (t, s) => groups.find((g) => g.teamId === t && g.stationId === s);
const statusName = {
  pending: "待審核",
  auto: "自動評分",
  graded: "已評分",
  redo: "需補交",
  empty: "待繳交",
};
function go(i) {
  page = i;
  revision++;
  render();
  window.scrollTo(0, 0);
}
function selectFilter(key, list, selected, title) {
  return `<select aria-label="${title}" onchange="${key}=this.value;render()"><option value="">${title}</option>${list.map(([k, v]) => `<option value="${k}" ${selected === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>`;
}
const action = (title, js, cls = "") =>
  `<button class="${cls}" onclick="${js}">${title}</button>`;
function render() {
  const { teams, stations, checkins, submissions, timer } = state,
    active = teams
      .filter((t) => t.activatedAt)
      .sort((a, b) => b.score - a.score);
  groups = checkins
    .filter((c) => c.stationId !== "hub" && station(c.stationId))
    .map((c, i) => {
      const items = submissions.filter(
          (r) => r.team_id === c.teamId && r.station_id === c.stationId,
        ),
        last = items.at(-1);
      return {
        ...c,
        i,
        items,
        last,
        status: last?.status || (c.stationId === "h3" ? "pending" : "empty"),
        version: items.length + "-" + (last?.revision || "") + "-" + c.task,
      };
    });
  $("nav").innerHTML = sections
    .map((x, i) => action(x, `go(${i})`, page === i ? "active" : ""))
    .join("");
  $("#heading").textContent = sections[page];
  let html = "",
    count = groups.filter((g) => g.status === "pending").length;
  if (!page) {
    html =
      '<div class="stats">' +
      [
        ["活動階段", phases[timer.status]],
        ["已啟用隊伍", active.length + " 隊"],
        ["待審核", count + " 關"],
        [
          "累計打卡",
          groups.filter((g) => g.stationId !== "tung").length + " 次",
        ],
      ]
        .map(
          ([a, b]) =>
            `<div class="stat"><small>${a}</small><strong>${b}</strong></div>`,
        )
        .join("") +
      "</div>";
    html +=
      `<div class="between"><h2>小隊動態</h2><button class="primary" onclick="filterStatus='pending';filterTeam=filterStation='';go(1)">前往審核 →</button></div><div class="grid">${active.map((t) => teamCard(t)).join("") || "等待小隊登入"}</div>
<div class="card"><h3>闖關進度</h3><div class="scroll"><table><thead><tr><th>小隊</th>${stations.map((s) => "<th>" + esc(s.name) + "</th>").join("")}</tr></thead><tbody>${active
        .map(
          (t) =>
            `<tr><td>${esc(t.name)}</td>${stations
              .map((s) => {
                const g = group(t.id, s.id);
                return (
                  "<td>" +
                  (g
                    ? action(
                        ["auto", "graded"].includes(g.status)
                          ? fmt(
                              g.stationId === "tung"
                                ? g.arrival + g.task
                                : g.task,
                            ) + " 分"
                          : statusName[g.status],
                        "review(" + g.i + ")",
                      )
                    : "—") +
                  "</td>"
                );
              })
              .join("")}</tr>`,
        )
        .join("")}</tbody></table></div></div><h3>最近動態</h3>` +
      events().slice(0, 7).join("");
  }
  if (page === 1 || page === 4) {
    html =
      '<div class="row">' +
      selectFilter(
        "filterTeam",
        teams.map((t) => [t.id, t.name]),
        filterTeam,
        "所有隊伍",
      ) +
      selectFilter(
        "filterStation",
        stations.map((t) => [t.id, t.name]),
        filterStation,
        "所有關卡",
      ) +
      (page === 1
        ? selectFilter(
            "filterStatus",
            Object.entries(statusName),
            filterStatus,
            "全部狀態",
          )
        : "") +
      "</div>";
    const shown = groups.filter(
      (g) =>
        (!filterTeam || g.teamId === filterTeam) &&
        (!filterStation || filterStation === g.stationId) &&
        (page === 4
          ? g.items.some((x) => x.file_id)
          : !filterStatus || g.status === filterStatus),
    );
    html +=
      '<div class="grid">' +
      (shown
        .map(
          (g) =>
            `<div class="card"><small>${time(g.last?.timestamp || g.time)}　${statusName[g.status]}</small><h3>${esc(team(g.teamId).name)} · ${esc(station(g.stationId).name)}</h3>${evidence(g)}${action("查看與評分 →", "review(" + g.i + ")", "wide")}</div>`,
        )
        .join("") || '<div class="card">目前沒有符合條件的紀錄。</div>') +
      "</div>";
  }
  if (page === 2)
    html =
      '<div class="grid">' +
      teams.map((t) => teamCard(t, true)).join("") +
      "</div>";
  if (page === 3)
    html =
      '<div class="grid">' +
      stations
        .filter((s) => s.id !== "tung")
        .map(
          (s) =>
            `<div class="card"><small>${s.kind}　${groups.filter((g) => g.stationId === s.id).length} 隊打卡</small><h3>${esc(s.name)}</h3><p>到站 ${fmt(s.arrivalPoints)}　任務 ${fmt(s.taskMax)}</p>${action(state.closed.includes(s.id) ? "恢復開放" : "關閉此站", `runAdminAction('closed',{stationId:'${s.id}',value:${!state.closed.includes(s.id)}})`)}</div>`,
        )
        .join("") +
      "</div>";
  if (page === 5)
    html =
      action("匯出成績 CSV", "downloadCSV()", "primary") + events().join("");
  if (page === 6) {
    const commands = {
      not_started: ["start"],
      running: ["pause", "buffer", "finish"],
      paused: ["resume", "buffer", "finish"],
      finished: ["buffer", "publish"],
      buffer: ["finish", "publish"],
      published: [],
    };
    html = `<div class="card"><small>${phases[timer.status]}</small><h2>活動流程</h2><div class="between"><b>倒數總長 ${timer.durationSec / 60} 分鐘</b>${["not_started", "running", "paused"].includes(timer.status) ? action("調整時間", "editDuration()") : ""}</div><div class="chips">${commands[timer.status].map((c) => action(names[c], `runAdminAction('${c}')`, "primary")).join("")}</div><p>倒數歸零會停止一般闖關。開放發表後，只能在環形劇場打卡。</p></div>
<div class="card"><h3>全體公告</h3><p>${esc(state.notice || "尚無公告")}</p>${action("編輯公告", "notice()")}</div>
<div class="card"><h3>雨天備案</h3><p>關閉兩個步道站，直接開放環形劇場。草原替代任務由現場關主安排。</p>${action(state.rain ? "恢復晴天模式" : "啟用雨備", `runAdminAction('rain',{value:${!state.rain}})`)}</div>
<div class="card"><h3>資料管理</h3><p>重置前會複製整份試算表。原照片及操作紀錄保留，所有人需要重新登入。</p>${action("重置活動", `runAdminAction('reset')`, "danger")}</div>`;
  }
  if (!page)
    html =
      '<div class="chips"><button onclick="entryQR()">活動網址 QR Code</button><button onclick="openChat()" id="inbox">阿凡達通訊</button><button onclick="go(6)">活動設定</button></div>' +
      html;
  else
    html = '<button id="inbox" onclick="openChat()">阿凡達通訊</button>' + html;
  if (page === 3)
    html =
      '<div class="chips"><button onclick="stationQR()">關卡 QR Code · 列印</button>' +
      branchButton() +
      "</div>" +
      html;
  if (page === 6) html += branchButton();
  const scroll = $(".scroll")?.scrollLeft || 0,
    nav = $("nav");
  $("#content").innerHTML = html;
  if ($(".scroll")) $(".scroll").scrollLeft = scroll;
  loadPhotos($("#content"));
  tick();
  updateChat();
}
function teamCard(t, detail = false) {
  const own = groups.filter((g) => g.teamId === t.id && g.stationId !== "tung"),
    last = own.at(-1),
    trail = state.trail[t.id];
  return `<div class="card" style="border-top:4px solid ${esc(t.color)}"><div class="between"><b>${t.icon} ${esc(t.name)}</b><strong class="big">${fmt(t.score)}</strong></div><progress value="${own.length}" max="10"></progress><small>${own.length} / 10 站　${last ? esc(station(last.stationId).name) + " " + time(last.time) : t.activatedAt ? "已登入" : "尚未啟用"}</small>
${last && state.timer.status === "running" && Date.now() - Date.parse(last.time) > 1800000 ? '<p class="warning">已超過 30 分鐘未打卡</p>' : ""}
${trail ? "<p>步道 · " + esc(trail.status) + " " + time(trail.time) + "</p>" : ""}
${
  detail
    ? `<div class="chips">${["進入", "返回"].map((v) => action("步道" + v, `runAdminAction('trail',{teamId:'${t.id}',value:'${v}'})`)).join("")}</div><div class="chips">${[
        2000, 3000,
      ]
        .map((n) => {
          const undo = state.checkins.some(
            (c) => c.teamId === t.id && c.stationId === "penalty" + n,
          );
          return action(
            (undo ? "撤銷" : "扣 ") + fmt(n),
            `runAdminAction('${undo ? "undo" : "penalty"}',{teamId:'${t.id}',kind:'penalty${n}'})`,
            "danger",
          );
        })
        .join(
          "",
        )}</div>${action("查看任務", `filterTeam='${t.id}';filterStation=filterStatus='';go(1)`, "wide")}`
    : ""
}</div>`;
}
function events() {
  return [
    ...state.checkins.map((c) => [
      c.time,
      team(c.teamId)?.name,
      station(c.stationId)?.name || "遲到",
      "到站 " + c.arrival,
    ]),
    ...state.submissions.map((r) => [
      r.timestamp,
      team(r.team_id)?.name,
      station(r.station_id)?.name,
      r.file_id
        ? "上傳照片"
        : r.type === "host"
          ? "現場評分"
          : r.status === "auto"
            ? "自動評分 " + r.score
            : "繳交答案",
    ]),
    ...state.history.map((r) => [
      r.timestamp,
      team(r.team)?.name,
      station(r.station)?.name,
      (names[r.event] || r.event) + " " + r.detail,
    ]),
  ]
    .sort((a, b) => Date.parse(b[0]) - Date.parse(a[0]))
    .map(
      ([d, ...v]) =>
        `<div class="station"><small>${time(d)}</small> ${esc(v.filter(Boolean).join(" · "))}</div>`,
    );
}
function evidence(g) {
  return (
    g.items
      .filter((r) => r.content)
      .map((r) => {
        let v = r.content;
        try {
          v = JSON.parse(v).join(" ／ ");
        } catch {}
        return "<p>" + esc(v) + "</p>";
      })
      .join("") +
    '<div class="chips">' +
    g.items
      .filter((r) => r.file_id)
      .map(
        (r) =>
          `<button data-photo="${esc(r.file_id)}" onclick="zoom(this.dataset.photo)">載入照片…</button>`,
      )
      .join("") +
    "</div>"
  );
}
const thumbs = new Map();
async function loadPhotos(root) {
  for (const el of root.querySelectorAll("[data-photo]")) {
    if (!el.isConnected) return;
    const id = el.dataset.photo;
    try {
      if (!thumbs.has(id))
        thumbs.set(id, (await api({ action: "photo", id })).url);
      el.innerHTML = `<img src="${thumbs.get(id)}" alt="放大照片">`;
    } catch {
      el.textContent = "點選重試";
    }
  }
}
async function zoom(id) {
  try {
    const url = (await api({ action: "photo", id, full: true })).url;
    const el = document.createElement("dialog");
    el.innerHTML = `<article><button class="close">×</button><img class="preview" src="${url}" alt="任務照片"></article>`;
    document.body.append(el);
    el.onclick = () => el.close();
    el.onclose = () => el.remove();
    el.showModal();
  } catch (e) {
    toast(e.message);
  }
}
function review(i) {
  const g = groups[i],
    s = station(g.stationId),
    t = team(g.teamId);
  if (s.id === "tung" && g.arrival) {
    modal(
      "<h2>桐花平台 · " +
        esc(t.name) +
        "</h2><p>已自動加 500 分</p>" +
        evidence(g),
    );
    loadPhotos($("#panel"));
    return;
  }
  const guide = {
    tung: "確認腳踏車雕像與比讚手勢，符合即可給 500 分。",
    s1: "廟口下聯、廟周圍石獅數量。答對 0／1／2 題給 1500／1750／2000。",
    s2: "全隊箭頭與風向是否一致",
    s3: "至少兩件石雕，每張至少兩人入鏡",
    s4: "依八句位置自動計分",
    s5: "山、河、港口與隊旗，俯拍作品",
    s6: "星空與月相兩題自動計分",
    s7: "水色、植物、生物、垃圾、1～5 分健康評分與觀察理由，附愛心合照",
    h1: "隊輔確認點名、全隊敲鐘合照，折返也算完成",
    h2: "蕨類或蘚苔照片與辨認依據",
    h3: "用餐時分享「我的冒險島」60 秒，完成自我介紹與冒險分享、感謝、下學期報名及致謝三句，給 5,000 分。",
  };
  const suggestion =
    ["s4", "s6"].includes(s.id) && g.status === "pending" ? g.last?.score : "";
  modal(`<small>${esc(t.name)}　${statusName[g.status]}</small><h2>${esc(s.name)}</h2><p class="warning">${guide[s.id]}${suggestion ? " · 系統建議 " + fmt(suggestion) + " 分，確認後才入分" : ""}</p>${evidence(g)}
<label>關主評語<input maxlength="300" id="feedback" value="${esc(g.last?.feedback)}"></label>
<label>該站任務總分（最高 ${s.taskMax}）<input id="score" type="number" min="0" max="${s.taskMax}" value="${suggestion || g.task || ""}"></label>
<div class="chips">${(s.id === "h3" ? [0,5000] : s.id === "tung" ? [0, 500] : [1500, 1750, s.taskMax]).map((n) => action(n, `document.querySelector('#score').value=${n}`)).join("")}</div>
<div class="chips">${s.id === "h3" ? "" : action("要求補交", "grade(true)")}${action("確認給分", "grade(false)", "primary")}</div>`);
  loadPhotos($("#panel"));
  window.grade = (redo) => {
    if (!redo && !$("#score").value) return toast("請填分數");
    runAdminAction(redo ? "redo" : "review", {
      teamId: t.id,
      stationId: s.id,
      points: Number($("#score").value),
      version: g.version,
      feedback: $("#feedback").value,
    });
  };
}
function editDuration() {
  modal(
    `<h2>調整倒數時間</h2><form id="setDuration"><label>活動總長（分鐘）<input required type="number" min="1" max="1440" step="1" id="duration" value="${state.timer.durationSec / 60}"></label><p>保留已用時間，暫停時間不計。若總長短於已用時間，倒數將直接歸零。</p><p class="warning">手冊集合時間與支線關閉由關主另行安排，調整後請同步公告。</p><button class="primary wide">儲存時間</button></form>`,
  );
  $("#setDuration").onsubmit = (e) => {
    e.preventDefault();
    runAdminAction("duration", { value: Number($("#duration").value) });
  };
}
function notice() {
  modal(
    `<h2>編輯公告</h2><textarea maxlength="300" id="message">${esc(state.notice)}</textarea><button class="primary wide" onclick="runAdminAction('notice',{value:document.querySelector('#message').value})">發布（留白清除）</button>`,
  );
}
async function runAdminAction(command, params = {}) {
  if (busy) return;
  if (command === "reset") {
    params.confirm = prompt("輸入「重置活動」清除本場成績與紀錄");
    if (params.confirm !== "重置活動") return;
  } else if (
    !confirm(
      [
        names[command],
        team(params.teamId)?.name,
        station(params.stationId)?.name,
        command === "branches"
          ? params.value
            ? "立即關閉全部隱藏支線"
            : "重新開放全部隱藏支線"
          : params.value,
        params.kind?.slice(7),
        command === "review" ? params.points + " 分" : "",
      ]
        .filter(Boolean)
        .join(" · ") + "？",
    )
  )
    return;
  busy = true;
  try {
    toast("正在更新，請稍候…");
    await api({
      action: command === "branches" ? "branches" : "admin",
      command,
      ...params,
    });
    if (command === "reset") return logout();
    closePanel();
    await refresh();
    toast("已更新");
  } catch (e) {
    toast(e.message);
  } finally {
    busy = false;
  }
}
function downloadCSV() {
  const rows = [
    ["隊伍", "總分", "鏡面池", ...state.stations.map((s) => s.name), "扣分"],
    ...state.teams.map((t) => [
      t.name,
      t.score,
      state.checkins.find((c) => c.teamId === t.id && c.stationId === "hub")
        ?.arrival || 0,
      ...state.stations.map((s) => {
        let g = group(t.id, s.id);
        return g ? g.arrival + g.task : 0;
      }),
      state.checkins
        .filter((c) => c.teamId === t.id && c.arrival < 0)
        .reduce((n, c) => n + c.arrival, 0),
    ]),
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\uFEFF" +
          rows
            .map((r) =>
              r
                .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
                .join(","),
            )
            .join("\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "麻布山林成績.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
boot();
