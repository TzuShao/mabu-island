let pending = [],
  sending = false;
function database() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("mabu3", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("outbox", { keyPath: "requestId" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function dbOp(fn) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tr = db.transaction("outbox", "readwrite"),
      r = fn(tr.objectStore("outbox"));
    tr.oncomplete = () => {
      db.close();
      resolve(r?.result);
    };
    tr.onabort = () => reject(tr.error);
  });
}
async function reloadQueue() {
  pending = (await dbOp((store) => store.getAll()))
    .filter((x) => x.teamId === myTeamId && x.epoch === state.epoch)
    .sort((a, b) => a.ts - b.ts);
  $("#pending").hidden = !pending.length;
  $("#pending").textContent =
    `${pending.length} 筆待送出 · ${pending.some((q) => q.reason) ? "需要處理" : "查看進度"} →`;
}
async function enqueue(batch) {
  const ts = Date.now(),
    items = batch.map((v, i) => ({
      ...v,
      requestId: crypto.randomUUID(),
      teamId: myTeamId,
      epoch: state.epoch,
      ts: ts + i,
    }));
  await dbOp((store) => items.forEach((x) => store.put(x)));
  await reloadQueue();
  processQueue();
}
async function processQueue() {
  if (sending || !navigator.onLine || !myTeamId) return;
  sending = true;
  try {
    await reloadQueue();
    for (const item of pending) {
      if (item.reason) continue;
      try {
        const r = await api(item);
        await dbOp((store) => store.delete(item.requestId));
        if (r.auto)
          setTimeout(
            () =>
              toast(
                `答對 ${r.correct} / ${r.total}，本次 ${fmt(r.taskPoints)} 分，保留最高分`,
              ),
            900,
          );
      } catch (e) {
        if (!e.permanent) break;
        item.reason = e.message;
        await dbOp((store) => store.put(item));
      }
      await reloadQueue();
      await refresh();
      if ($("#dialog").open && $("#outbox")) queuePanel();
    }
  } catch (e) {
    toast("無法讀取手機暫存，請保留照片原檔");
  } finally {
    sending = false;
  }
}
function queuePanel() {
  modal(
    `<h2 id="outbox">送出紀錄</h2>${pending.map((q) => `<div class="card"><b>${esc(station(q.stationId).name)} · ${q.answer ? "答案" : "照片"}</b><p>${esc(q.reason || "已存手機，連線時自動送出")}</p><button onclick="retry('${q.requestId}')">重試</button> <button class="danger" onclick="retry('${q.requestId}',true)">捨棄</button></div>`).join("") || "全部已送達"}`,
  );
}
async function retry(id, discard = false) {
  if (sending) return toast("正在傳送，請稍後再試");
  const item = pending.find((q) => q.requestId === id);
  if (discard && !confirm("確定刪除這筆尚未送達的資料？")) return;
  item.reason = "";
  await dbOp((s) => (discard ? s.delete(id) : s.put(item)));
  await reloadQueue();
  queuePanel();
  processQueue();
}
async function compress(file) {
  const image = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    scale = Math.min(1, 1536 / Math.max(image.width, image.height));
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.79).split(",")[1];
}
window.addEventListener("online", processQueue);
setInterval(processQueue, 30000);
