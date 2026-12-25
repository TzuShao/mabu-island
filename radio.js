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
    `<h2>${IS_ADMIN ? "阿凡達通訊" : "公告/呼叫"}</h2><div class="warning" id="broadcast"></div><div class="chips"><button id="boardTab" onclick="switchRadio(true)">全員公告</button><button id="privateTab" class="active" onclick="switchRadio(false)">${IS_ADMIN ? "小隊私訊" : "私訊阿凡達"}</button></div><section id="publicBoard" hidden><div id="boardList" aria-live="polite"></div>${IS_ADMIN ? "" : '<label>全員可見 · 顯示隊名 <small id="charCount">0 / 15</small><input id="shortMsg" oninput="countMessage()" placeholder="最多 15 個字元" autocomplete="off"></label><button id="broadcastSend" disabled class="wide primary" onclick="broadcastTeam()">發送給全員</button>'}</section><section id="privateBoard">${IS_ADMIN ? adminTop : "<p>訊息只傳給總關主。緊急狀況請直接找隊輔，別等回覆。</p>"}${channel ? '<div id="thread" aria-live="polite"></div>' + (IS_ADMIN ? "" : quick) + '<textarea id="chatInput" maxlength="240" aria-label="訊息" placeholder="請寫下位置與情況"></textarea><button id="chatSend" class="wide primary" onclick="sendChat()">送出訊息</button>' : "<p>目前沒有已啟用的小隊。</p>"}</section>`,
  );
  threadKey = "";
  if (!id && boardUnread()) switchRadio(true);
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
    $("#broadcast").textContent = "關主公告 · " + (state.notice || "尚無公告");
  const isOpen = $("#dialog").open && $("#publicBoard");
  if (isOpen) paintBoard();
  if (isOpen && $("#thread") && !$("#privateBoard").hidden) {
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
  const privateCount = state.teams.filter((t) => unread(t.id)).length;
  if (isOpen) {
    $("#privateTab").classList.toggle("hasNews", !!privateCount);
    $("#boardTab").classList.toggle("hasNews", boardUnread());
  }
  const count = privateCount + Number(boardUnread());
  for (const b of document.querySelectorAll("#inbox,.chatShortcut")) {
    b.classList.toggle("hasUnread", !!count);
    b.textContent =
      (IS_ADMIN ? "阿凡達通訊" : "公告/呼叫") + (count ? " ● " + count : "");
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

const boardKey = () =>
  "board-" + sessionKey + "-" + state.epoch + "-" + (myTeamId || "staff");
const latestBoard = () => String(state.board?.at(-1)?.timestamp || "");
function boardUnread() {
  return !!latestBoard() && localStorage.getItem(boardKey()) !== latestBoard();
}
function paintBoard() {
  const list = $("#boardList");
  if (!$("#publicBoard").hidden)
    localStorage.setItem(boardKey(), latestBoard());
  if (list.dataset.last === latestBoard()) return;
  list.dataset.last = latestBoard();
  list.innerHTML =
    [...(state.board || [])]
      .reverse()
      .map(
        (m) =>
          `<div class="bubble"><small>${esc(m.name)} · ${time(m.timestamp)}</small><br>${esc(m.detail)}</div>`,
      )
      .join("") || "<p>還沒有小隊公告。</p>";
  list.scrollTop = 0;
}
function switchRadio(pub) {
  $("#publicBoard").hidden = !pub;
  $("#privateBoard").hidden = pub;
  $("#boardTab").classList.toggle("active", pub);
  $("#privateTab").classList.toggle("active", !pub);
  threadKey = "";
  updateChat();
}
function countMessage() {
  const n = Array.from($("#shortMsg").value.trim()).length;
  $("#charCount").textContent = n + " / 15";
  $("#charCount").classList.toggle("danger", n > 15);
  $("#broadcastSend").disabled = !n || n > 15;
}
async function broadcastTeam() {
  const field = $("#shortMsg"),
    text = field.value.trim(),
    b = $("#broadcastSend");
  if (!text || Array.from(text).length > 15 || b.disabled) return;
  if (
    !confirm(
      "以「" + me.name + "」的名義向所有小隊及關主公告「" + text + "」？",
    )
  )
    return;
  field.disabled = b.disabled = true;
  try {
    await api({ action: "broadcast", text });
    field.value = "";
    await refresh();
    toast("已發送全員公告");
  } catch (e) {
    toast(e.message);
  } finally {
    field.disabled = false;
    if (field.isConnected) countMessage();
  }
}
