const publicURL = "https://tzushao.github.io/mabu-island/";
function qrSVG(text) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 8, margin: 32, scalable: true });
}
function entryQR() {
  modal(
    `<small>新竹慈少班特別企劃</small><h2>掃碼進入冒險探索島</h2><div class="qrBox">${qrSVG(publicURL)}</div><p>${publicURL}</p><button class="primary wide" onclick="window.print()">列印入口 QR Code</button>`,
  );
}
function stationQR() {
  if (!state.codes) return toast("等待後端更新，請先使用本機列印版。");
  modal(
    `<h2>關卡代碼牌</h2><p>僅供關主列印。請分別放置於各站，不要公開整份清單。</p><button class="primary wide" onclick="window.print()">列印全部關卡</button><section class="signs">${state.codes.map(([id, code]) => `<div class="sign"><small>新竹慈少班 · ${id.startsWith("h") ? "隱藏支線" : "主線"} ${id.slice(1)}</small><h2>${esc(station(id).name)}</h2><div class="qrBox">${qrSVG(code)}</div><strong>${esc(code)}</strong><p>在本站任務按「掃描 QR Code」，確認代碼後打卡。</p></div>`).join("")}</section>`,
  );
}
function branchButton() {
  const closed = ["h1", "h2", "h3"].every((id) => state.closed.includes(id));
  return `<button class="wide" onclick="runAdminAction('branches',{value:${!closed}})">${closed ? "重新開放三條支線" : "11:00 集合提醒 · 立即關閉三條支線"}</button>`;
}
