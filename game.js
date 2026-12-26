if (new URLSearchParams(location.search).has("admin"))
  location.replace("./admin.html");
let page = 0,
  photos = [],
  audioCtx,
  taskId,
  lastPage = -1;
const quality = () => localStorage.quality || "精緻",
  pixelRatio = () => (quality() === "省電" ? 1 : Math.min(devicePixelRatio, 2)),
  is3D = () => quality() !== "2D" && !islandFailed;
const station = (id) =>
    id === "hub"
      ? { id, name: "鏡面池" }
      : id === "tung"
        ? { id, name: "桐花平台" }
        : state.stations.find((s) => s.id === id),
  check = (id) => state.checkins.find((c) => c.stationId === id),
  mine = (id) => state.submissions.filter((q) => q.stationId === id);
const hiddenUnlocked = (s) => !s.locked,
  stationName = (s) =>
    s.locked
      ? s.name
      : { h1: "步道入口", h2: "步道中段", h3: "環形劇場" }[s.id] || s.name;
function progress(s) {
  const id = s.id,
    ck = check(id),
    subs = mine(id),
    latest = subs.at(-1);
  if (pending.some((q) => q.stationId === id)) return "待送出";
  if (!ck) return s.locked ? "未解鎖" : "未到站";
  if (latest?.transit) return "傳輸中";
  if (latest?.status === "redo") return "待審核";
  if (latest?.status === "pending") {
    if (id === "s3" && subs.filter((x) => x.type === "photo").length < 2)
      return "傳輸中";
    if (["s7", "h2"].includes(id) && !subs.some((x) => x.type === "photo"))
      return "傳輸中";
    return "待審核";
  }
  if (ck.task || latest) return "完成";
  return id === "h3" ? "待評分" : "待繳交";
}
function closed(s) {
  return (
    state.closed.includes(s.id) || (state.rain && ["h1", "h2"].includes(s.id))
  );
}
function allowed(id) {
  return (
    (state.timer.status === "running" && remaining() > 0) ||
    (id === "h3" && state.timer.status === "buffer")
  );
}
function tag(s) {
  const v = progress(s);
  return `<span class="tag ${v === "完成" ? "gold" : check(s.id) ? "violet" : ""}">${closed(s) ? "暫停開放" : v}</span>`;
}
function go(i) {
  page = i;
  $("#map").hidden = !!page;
  $("#content").hidden = !page;
  $("#content").scrollTop = 0;
  render(state);
}
const paths = [
  "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16",
  "M4 4h16v17H4zM8 9h8M8 13h8M8 17h5",
  "M9 17h6M10 21h4M9 15C-5-1 29-1 15 15",
  "M5 21v-3a7 6 0 0 1 14 0v3zM8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
];
function render(prev) {
  const stations = state.stations,
    done = stations.filter((s) => progress(s) === "完成"),
    main = done.filter((s) => s.kind === "主線").length;
  $("#team").textContent = me.icon + " " + me.name;
  $("#points").innerHTML =
    `${fmt(me.score)} 分<small>主線 ${main} / 7　支線 ${done.length - main} / 3</small>`;
  $("#phase").textContent =
    state.timer.status === "running" ? "剩餘時間" : "活動狀態";
  $("#notice").textContent = [
    state.rain ? "雨備中，請勿進入步道。" : "",
    state.notice,
    boardUnread()
      ? state.board.at(-1).name + " 公告 · " + state.board.at(-1).detail
      : "",
    state.timer.status === "running" && remaining() < 1200
      ? "請準備返回鏡面池集合。"
      : "",
    ({buffer:"發表時間到了！請準備 60 秒的「我的冒險島」分享。",settle:"關主正在確認各隊加分，敬請期待！",published:"成績已公布，請至「小隊」查看。"})[state.timer.status],
  ]
    .filter(Boolean)
    .join("　");
  if (!prev) {
    reloadQueue()
      .then(() => {
        render(state);
        processQueue();
      })
      .catch(() => toast("裝置不支援離線儲存"));
    if (!localStorage.guide3) {
      help(true);
      localStorage.guide3 = 1;
    }
  }
  if (prev && prev.unlocked && !prev.unlocked.h1 && state.unlocked.h1)
    toast("霧散了！第一座隱藏島已解鎖");
  if (prev && me.score > prev.teams[0].score)
    celebrate(me.score - prev.teams[0].score);
  if (lastPage !== page) {
    $("nav").innerHTML = ["地圖", "任務", "提示", "小隊"]
      .map(
        (x, i) =>
          `<button class="${i === page ? "active" : ""}" onclick="go(${i})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[i]}"/></svg>${x}</button>`,
      )
      .join("");
    lastPage = page;
  }
  markHints();
  if (!page) {
    portrait = matchMedia("(orientation: portrait)").matches;
    $("#quality").textContent = islandFailed ? "2D" : quality();
    if (is3D()) {
      $("#flat").hidden = true;
      $("#islandWrap").hidden = false;
      $("#resetView").hidden = false;
      updateIsland(me, new Set(state.checkins.map((c) => c.stationId)));
    } else showFlat();
    return;
  }
  let html = "";
  if (page === 1)
    html =
      `<small>FIELD NOTES　/　${done.length} 關完成</small><h2>任務手冊</h2><div class="chips"><button onclick="openSheet('hub')">集合 · 鏡面池 <small>${check("hub") ? "✓ 已得 500 分" : "+500"}</small></button><button onclick="openSheet('tung')">驚喜 · 桐花平台 <small>${bonusStatus()}</small></button></div>` +
      [...stations]
        .sort((a, b) => priority(a) - priority(b))
        .map(
          (s) =>
            `<button class="station" onclick="openSheet('${s.id}')"><div>${esc(s.name)}<small>${s.kind} · ${check(s.id) ? "已得 " + fmt(check(s.id).arrival + check(s.id).task) : "最高 " + fmt(s.arrivalPoints + s.taskMax)} 分</small></div>${tag(s)}</button>`,
        )
        .join("");
  if (page === 2)
    html =
      "<small>TRAIL CLUES</small><h2>探索提示</h2>" +
      state.hints
        .map(
          (h, i) =>
            `<div class="card"><b>${h.unlocked ? "✦" : "◇"} ${esc(h.title)}</b><p>${h.unlocked ? esc(h.text) : h.at ? fmt(h.at) + " 分" + (!i ? "或啟用滿 20 分鐘" : "") + "解鎖" : "隱藏一打卡後解鎖"}</p></div>`,
        )
        .join("");
  if (page === 3)
    html = `<div class="passport"><small>新竹慈少班　/　探索護照</small><h2>${me.icon} ${esc(me.name)}</h2><strong>${fmt(me.score)}</strong> 分<div class="stamps">${stations.map((s, i) => `<span class="${done.includes(s) ? "won" : ""}">${done.includes(s) ? "✓" : i + 1}</span>`).join("")}</div>已完成 ${done.length} 關 · ${main === 7 ? "主線全制霸" : done.length >= 3 ? "山林探索家" : "初登島嶼"}</div>
${state.ranking ? '<h2>冒險成果</h2><a href="./champian" target="_blank" rel="noopener">查看全場成績與各站冠軍 →</a>' + state.ranking.map((t) => `<div class="station">${state.ranking.findIndex(x=>x.score===t.score)+1}　${esc(t.name)} <b>${fmt(t.score)}</b></div>`).join("") + '<button onclick="souvenir()">下載紀念卡</button>' : ""}
${["finished","buffer","settle","published"].includes(state.timer.status)||(state.timer.status==="running"&&remaining()===0)?'<div class="card"><a href="./records" target="_blank" rel="noopener">查看各隊闖關積分 ↗</a><p>不含發表積分與最後加分。</p></div>':""}
${state.extra?'<div class="station">額外加分 <b>+'+fmt(state.extra)+'</b></div>':""}
<h3>積分明細</h3>${state.checkins.map((c) => `<div class="station">${esc(station(c.stationId)?.name || "遲到扣分")}<small>${fmt(c.arrival + c.task)} 分</small></div>`).join("") || "尚未打卡"}
<div class="chips"><button onclick="help()">活動與求助</button><button class="chatShortcut" onclick="openChat()">公告/呼叫</button><button onclick="sound()">音效 ${localStorage.sound === "on" ? "開" : "關"}</button><button onclick="if(confirm('確定登出？未送出的資料需登入原隊伍才會續傳。'))logout()">登出</button></div>`;
  $("#content").innerHTML = '<div class="book">' + html + "</div>";
}
function setQuality() {
  localStorage.quality = { 精緻: "省電", 省電: "2D", "2D": "精緻" }[quality()];
  if (island) island.renderer.setPixelRatio(pixelRatio());
  render(state);
}
function showFlat() {
  $("#islandWrap").hidden = true;
  $("#flat").hidden = false;
  $("#resetView").hidden = true;
  $("#quality").textContent = "2D";
  const pos = Object.fromEntries(
    Object.entries(ISLAND_POS).map(([id, [x, z]]) => [
      id,
      portrait
        ? [50 + z * 0.95, 51 - (x + 5) * 0.65]
        : [50 + (x + 5) * 0.81, 51 + z * 0.97],
    ]),
  );
  $("#flat").innerHTML =
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">' +
    BRIDGES.map(
      ([a, b]) =>
        '<line stroke="#498e79" stroke-width=".6" stroke-dasharray="1 0.5" x1="' +
        pos[a][0] +
        '" y1="' +
        pos[a][1] +
        '" x2="' +
        pos[b][0] +
        '" y2="' +
        pos[b][1] +
        '"/>',
    ).join("") +
    "</svg>" +
    Object.entries(pos)
      .map(
        ([id, [x, y]]) =>
          `<button class="pin ${check(id) ? "done-label" : ""}" style="left:${x}%;top:${y}%" ${["fusen", "yongshan"].includes(id) ? "disabled" : `onclick="openSheet(\'${id}\')"`}>${esc(station(id) ? stationName(station(id)) : { hub: "鏡面池", fusen: "富森", yongshan: "詠山館" }[id])}</button>`,
      )
      .join("");
}
function focusStation(id) {
  const [x, z] = ISLAND_POS[id];
  flyTo({
    theta: island.cam.theta,
    phi: 0.62,
    radius: 54,
    tx: x,
    ty: 3,
    tz: z,
  });
  openSheet(id);
}
function help(intro = false) {
  modal(
    `<h2>${intro ? "歡迎登島" : "安全與求助"}</h2><p>點地圖島名或「任務」選站，到站掃描 QR Code 或輸入現場代碼。打卡後記得繳交，看到「待審核」或「完成」才算送達。</p><p>雙指縮放，拖曳旋轉，按指北箭頭回到全景。點畫質可切換省電或 2D。</p><div class="warning">需要協助請找隨隊隊輔、關主或鏡面池集合點行政人員。水邊不奔跑、不下水。僅能由隊輔陪同，11:00 前登記進入步道。雨天不進入。</div><button class="wide primary" onclick="closePanel()">知道了</button>`,
  );
}
function resultCard(id, points, feedback, solution) {
  const tc = TASK_CONTENT[id];
  const answers = id === "s4"
    ? "<p>" + solution.answer.split("").join(" → ") + "</p><ol>" +
      solution.answer.split("").map(k=>"<li>"+k+"　"+esc(tc.questions.items[k])+"</li>").join("")+"</ol>"
    : "<ol>"+solution.answers.map((key,i)=>{
        const question = tc.questions.questions[i];
        const label = question.labels?.[question.options.indexOf(key)];
        return "<li>"+esc(key)+(label?"　"+esc(label):"")+"</li>";
      }).join("")+"</ol>";
  return `<section class="quizResult"><h3>任務得分 ${fmt(points)} 分</h3>${esc(feedback)}<h3>正確答案</h3>${answers}</section>`;
}
function showResult(id, result) {
  if ($("#dialog").open || taskId !== id) {
    toast(station(id).name+"已計分，開啟本站查看正確答案");
    return;
  }
  modal("<h2>"+esc(station(id).name)+"</h2>"+resultCard(id,result.taskPoints,
    "答對 "+result.correct+" / "+result.total,result.solution)+
    '<button class="wide primary" onclick="closePanel()">知道了</button>');
}
function choiceButtons(options,labels,selected,index){
  return `<input class="answer" type="hidden" value="${esc(selected)}"><div class="quizChoices">${options.map((value,j)=>
    `<button data-value="${esc(value)}" aria-pressed="${selected===value}" class="${selected===value?"active":""}" onclick="chooseOption(this,${index})">${esc(value)}${labels?"　"+esc(labels[j]):""}</button>`).join("")}</div>`;
}
function openSheet(id) {
  taskId = id;
  photos = [];
  if (id === "tung") return bonusPanel();
  if (id === "hub") return hubPanel();
  const s = station(id),
    tc = s.task || TASK_CONTENT[id],
    subs = mine(id),
    last = subs.at(-1);
  let html = `<small>${s.kind} ${id.slice(1)}　${tag(s)}</small><h2>${esc(s.name)}</h2>`;
  if (s.locked || closed(s))
    return modal(
      html +
        (closed(s)
          ? "此站暫停開放"
          : id === "h1"
            ? "累積 8,000 分解鎖"
            : "隱藏一打卡後解鎖"),
    );
  html += `<div class="passport"><small>到站 +${fmt(s.arrivalPoints)}　任務最高 ${fmt(s.taskMax)}</small><h3>${esc(tc.taskTitle)}</h3>${esc(tc.taskDesc)}</div>${tc.safety ? '<p class="warning">' + esc(tc.safety) + "</p>" : ""}`;
  if(tc.lines)html+="<ol class='brief'>"+tc.lines.map(line=>"<li>"+esc(line)+"</li>").join("")+"</ol>";
  if(last?.solution)html+=resultCard(id,last.score,last.feedback,last.solution);
  else if (last?.feedback) html += "<p>關主回覆　" + esc(last.feedback) + "</p>";
  if(progress(s)==="傳輸中")return modal(html+'<p class="arrived">本隊正在傳輸，請用原手機連線續傳。不必重複繳交。</p>');
  if (check(id))
    html += `<div class="arrived">✓ 已打卡 +${fmt(check(id).arrival)} 分 · ${progress(s)}<br>${progress(s) === "完成" ? "任務分 " + fmt(check(id).task) + " / " + fmt(s.taskMax) : progress(s) === "待審核" ? "已送達，關主審核後更新分數。" : id === "h3" ? "請準備用餐時的分享，完成後由關主給分。" : "請在下方完成任務並繳交。"}</div>`;
  if (!allowed(id)) return modal(html + "目前未開放打卡和繳交");
  if (!check(id))
    return modal(
      html +
        `<form onsubmit="arrive(event)"><label>現場代碼 · 5 碼英數<input required id="arrival" maxlength="5" pattern="[A-Za-z0-9]{5}" autocapitalize="characters" autocomplete="off"></label><button type="submit" class="primary wide">到站打卡</button></form>${scanControls()}`,
    );
  if (tc.submitType === "host") return modal(html);
  if (pending.some((q) => q.stationId === id)) return queuePanel();
  if (["完成", "待審核"].includes(progress(s))) return modal(html);
  let values = JSON.parse(localStorage.getItem(draftKey()) || "[]"),
    q = tc.questions;
  if (q?.type === "ordering") {
    html += '<div id="order" class="order"></div>';
  } else if (q) {
    const questions =
      id === "s7"
        ? [
            "水色",
            "岸邊植物",
            "昆蟲或鳥類證據（可填「未觀察到」）",
            "垃圾有無",
            "健康評分（1～5 分）","寫下一個看得見的理由",
          ].map((q) => ({ q }))
        : q.questions || [{ q: q.prompt }];
    questions.forEach(({ q, options, labels }, i) => {
      if(id==="s7" && i===4)options=["1","2","3","4","5"];
      html +=
        `<label>${esc(q)}</label>` +
        (options
          ? choiceButtons(options,labels,values[i],i)
          : `<input class="answer" maxlength="600" value="${esc(values[i])}" oninput="saveDraft()">`);
    });
  }
  if (tc.submitType.includes("photo"))
    html += `<label>任務照片 ${id === "s3" ? "（至少兩張，可分次選取）" : ""}<input type="file" accept="image/*" multiple onchange="choosePhotos(this)"></label><div id="photos" class="chips"></div>`;
  modal(
    html +
      `<p class="warning">每隊每關只能繳交一次，請全隊確認後再送出。</p><button class="wide primary" id="send" onclick="submitTask()">繳交任務</button>`,
  );
  if ($("#order")) sortCards(values);
}
function draftKey() {
  return (["s1","s6","s7","h2"].includes(taskId)?"draft6-":"draft3-") + state.epoch + "-" + myTeamId + "-" + taskId;
}
function answers() {
  return [...document.querySelectorAll(".answer")].map((el) => el.value.trim());
}
function saveDraft() {
  localStorage.setItem(draftKey(), JSON.stringify(answers()));
}
function chooseOption(el,i){
  for(const b of el.parentNode.querySelectorAll("button")){
    b.classList.toggle("active",b===el);
    b.setAttribute("aria-pressed",String(b===el));
  }
  document.querySelectorAll(".answer")[i].value=el.dataset.value;
  saveDraft();
}
function sortCards(v) {
  const items = TASK_CONTENT.s4.questions.items;
  localStorage.setItem(draftKey(), JSON.stringify(v));
  $("#order").innerHTML =
    `<p>${v.join(" → ") || "依序點選句子，點已選句子可移除。"}</p>` +
    [...v, ...Object.keys(items).filter((k) => !v.includes(k))]
      .map(
        (k) =>
          `<button class="${v.includes(k) ? "active" : ""}" onclick="sortCards(${JSON.stringify(v.includes(k) ? v.filter((x) => x !== k) : v.concat(k)).replaceAll('"', "&quot;")})">${k}　${items[k]}</button>`,
      )
      .join("") +
    '<button onclick="sortCards([])">重新排序</button>';
}
async function choosePhotos(el) {
  const b = $("#send");
  el.disabled = true;
  b.disabled = true;
  try {
    for (const file of el.files) {
      const data = await compress(file);
      if (!el.isConnected) return;
      photos.push(data);
      preview();
    }
  } catch {
    toast("照片讀取失敗，請改選其他照片");
  } finally {
    b.disabled = false;
    el.disabled = false;
    el.value = "";
  }
}
function preview() {
  $("#photos").innerHTML = photos
    .map(
      (p, i) =>
        `<button onclick="photos.splice(${i},1);preview()">移除 ×<br><img alt="照片預覽" src="data:image/jpeg;base64,${p}"></button>`,
    )
    .join("");
}
async function submitTask() {
  const id = taskId,
    b = $("#send"),
    answer =
      id === "s4" ? JSON.parse(localStorage.getItem(draftKey())) : answers();
  if (answer.some((v) => !v) || (id === "s4" && answer.length !== 8))
    return toast("請完成所有題目");
  const tc = station(id).task || TASK_CONTENT[id];
  if (id === "tung" && photos.length !== 1) return toast("請選一張比讚合照");
  if (tc.submitType.includes("photo") && photos.length < (id === "s3" ? 2 : 1))
    return toast("請補齊任務照片");
  if (mine(id).length || pending.some(q=>q.stationId===id)) return openSheet(id);
  if (!confirm("每隊只能繳交一次。確定送出"+(photos.length?"（含 "+photos.length+" 張照片）":"")+"？")) return;
  if(id==="s7")answer.splice(4,2,answer[4]+" 分，"+answer[5]);
  const batch = photos.map((dataBase64) => ({
    action: "upload_photo",
    stationId: id,
    dataBase64,
  }));
  if (answer.length) batch.unshift({ action: "submit", stationId: id, answer });
  b.disabled = true;
  try {
    await enqueue(batch);
    closePanel();
    render(state);
    toast("已存手機，送達後會更新狀態");
  } catch {
    toast("手機暫存失敗，請保留原檔並檢查儲存空間");
  } finally {
    b.disabled = false;
  }
}
const priority = (s) => ({ s6: 1, s7: 2, s1: 3 })[s.id] || 4;
function bonusStatus() {
  const ck = check("tung"),
    p = progress(station("tung"));
  return p === "完成"
    ? "✓ 已得 " + (ck.arrival + ck.task) + " 分"
    : p === "未到站"
      ? "最高 500 分"
      : p;
}
function markHints() {
  const button = $("nav button:nth-child(3)");
  const key = "hints-" + state.epoch + "-" + myTeamId;
  const open = state.hints
    .map((h, i) => (h.unlocked ? String(i) : ""))
    .filter(Boolean);
  if (page === 2) localStorage.setItem(key, open.join(","));
  const seen = (localStorage.getItem(key) || "").split(",");
  const count = open.filter((k) => !seen.includes(k)).length;
  button.classList.toggle("fresh", count > 0);
  button.dataset.count = count;
  button.setAttribute(
    "aria-label",
    count ? "提示，有 " + count + " 則新線索" : "提示",
  );
}
function hubPanel() {
  const lines = [
    "這裡是起點，也是中午的集合點。",
    "11:30 闖關活動結束，所有小隊必須回到鏡面池集合。",
    "11:00 阿凡達會先關閉隱藏支線，請各小隊把握時間，用智慧獲取高分！",
    "水域區不可下水，步道段請小心慢行。探索地圖遇到問題，可詢問隊輔或透過「公告/呼叫」聯絡阿凡達。",
    "打卡傳輸約為5秒鐘，即可收到分數。星月草坪與荷塘自動計分，其他任務由關主審核後更新分數。",
  ];
  const test = check("hub")
    ? '<div class="arrived">✓ 全隊已確認 · 已得 500 分</div>'
    : state.timer.status === "not_started" || allowed("hub")
      ? `<form class="ack" onsubmit="arrive(event,true)"><label>整組是否瞭解上述活動事項?<br>輸入「Yes」即可+500分 !<input id="arrival" autocomplete="off" placeholder="Yes" required></label><button type="submit" class="primary wide">全隊確認 · +500 分</button></form>`
      : "目前未開放確認。";
  modal(
    `<h2>集合 · 鏡面池</h2><ol type="A" class="brief">${lines.map((x) => "<li>" + x + "</li>").join("")}</ol><button class="wide chatShortcut" onclick="openChat()">公告/呼叫</button>${test}`,
  );
}
async function arrive(e, ack = false) {
  e.preventDefault();
  stopScan();
  const form = e.target,
    id = ack ? "hub" : taskId,
    code = $("#arrival").value.trim();
  if (ack && !/^yes$/i.test(code)) return toast("請全隊確認後輸入 Yes");
  const marker = document.createElement("div");
  marker.className = "transmitting";
  marker.setAttribute("role", "status");
  marker.innerHTML = `<div class="spinner"></div><strong>${ack ? "確認傳送中" : "打卡傳送中"}</strong><p>請稍等，${ack ? "正在確認加分" : "任務畫面即將開啟"}…</p><small>約需 5 秒，請勿重複送出。</small>`;
  form.replaceWith(marker);
  const controls = [];
  while (marker.nextElementSibling)
    controls.push(marker.parentNode.removeChild(marker.nextElementSibling));
  marker.scrollIntoView({ block: "nearest" });
  try {
    const r = await api(
      ack
        ? { action: "ack", answer: code }
        : {
            action: "checkin",
            stationId: id,
            code,
            requestId: crypto.randomUUID(),
          },
    );
    ++serial;
    const points = r.points || (ack ? 500 : station(id).arrivalPoints);
    const fresh = !check(id);
    if (fresh) {
      state.checkins.push({
        teamId: myTeamId,
        stationId: id,
        arrival: points,
        task: 0,
        time: new Date().toISOString(),
      });
      me.score += points;
    }
    render(state);
    if (marker.isConnected && $("#dialog").open) openSheet(id);
    if (fresh && !r.already) celebrate(points);
    refresh();
  } catch (err) {
    if (!marker.isConnected || !$("#dialog").open) return;
    marker.replaceWith(form, ...controls);
    toast(
      err.permanent
        ? err.message
        : "尚未確認送達，請檢查網路後重試。同一關不會重複計分。",
    );
    $("#arrival").focus();
  }
}
document.addEventListener("pointerdown", () => {
  if (localStorage.sound === "on" && window.AudioContext) {
    audioCtx ??= new AudioContext();
    audioCtx.resume();
  }
});
function sound() {
  localStorage.sound = localStorage.sound === "on" ? "off" : "on";
  if (localStorage.sound === "on" && window.AudioContext) {
    audioCtx ??= new AudioContext();
    chime();
  }
  render(state);
}
function chime() {
  if (!audioCtx || localStorage.sound !== "on") return;
  const osc = audioCtx.createOscillator(),
    gain = audioCtx.createGain();
  osc.connect(gain).connect(audioCtx.destination);
  osc.frequency.value = 784;
  gain.gain.value = 0.07;
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.41);
}
function celebrate(n) {
  chime();
  if (localStorage.sound === "on") navigator.vibrate?.(40);
  if (!($("#dialog").open && $("#panel .arrived")))
    toast("探索成功　+" + fmt(n) + " 分");
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  for (let i = 0; i < 56; i++) {
    const el = document.createElement("span");
    el.className = "burst";
    el.textContent = ["✦", "★", "▰", "✧"][i % 4];
    el.style.cssText = `--x:${Math.cos(i * 2) * (115 + (i % 7) * 34)}px;--y:${Math.sin(i * 2) * (150 + (i % 9) * 34)}px;color:${["#f5a915", "#ff7057", "#18b79e", "#ffc43d", "#8e76ef"][i % 5]};font-size:${18 + (i % 6) * 5}px;animation-delay:${(i % 8) * 32}ms`;
    ($("#dialog").open ? $("#dialog") : document.body).append(el);
    setTimeout(() => el.remove(), 2000);
  }
}
function souvenir() {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 600;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#17483d";
  ctx.fillRect(0, 0, 960, 600);
  ctx.strokeStyle = "#ffce6e";
  ctx.strokeRect(30, 30, 900, 540);
  ctx.fillStyle = "#ffce6e";
  ctx.font = "36px sans-serif";
  ctx.fillText("麻布山林　/　冒險探索島", 78, 126);
  ctx.fillStyle = "#fffdf1";
  ctx.font = "bold 72px sans-serif";
  ctx.fillText(me.icon + " " + me.name, 78, 261);
  ctx.fillText(fmt(me.score) + " 分", 78, 380);
  ctx.font = "34px sans-serif";
  ctx.fillText(
    "探索護照　·　完成 " +
      state.stations.filter((s) => progress(s) === "完成").length +
      " 關",
    78,
    498,
  );
  const a = document.createElement("a");
  a.download = me.name + ".png";
  a.href = c.toDataURL();
  a.click();
}
$("#dialog").addEventListener("close", () => {
  stopScan();
  if (!page && island) $("#resetView").click();
});
boot();
