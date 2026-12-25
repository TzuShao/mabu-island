let camera,
  scanFrame,
  scanGeneration = 0;
function stopScan() {
  scanGeneration++;
  cancelAnimationFrame(scanFrame);
  camera?.getTracks().forEach((t) => t.stop());
  camera = null;
  if ($("#scanner")) $("#scanner").hidden = true;
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopScan();
});
function scanControls() {
  return `<div class="chips"><button type="button" onclick="scanLive()">掃描 QR Code</button><button type="button" onclick="document.getElementById('qrImage').click()">從照片讀取</button></div><input hidden type="file" accept="image/*" id="qrImage" onchange="scanImage(this)"><div id="scanner" hidden><video playsinline muted autoplay></video><button class="wide" onclick="stopScan()">停止掃描</button></div><small id="qrStatus" role="status">掃描後會自動填入，確認後再按「到站打卡」。</small>`;
}
function readQR(image, width, height, max) {
  const canvas = document.createElement("canvas"),
    scale = Math.min(1, max / Math.max(width, height));
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = jsQR(pixels.data, pixels.width, pixels.height, {
    inversionAttempts: "dontInvert",
  });
  if (!result) return false;
  const code = result.data.trim().toUpperCase();
  stopScan();
  if (!/^[A-Z0-9]{5}$/.test(code)) {
    $("#qrStatus").textContent = "請掃描本關的英數代碼，不能使用網址。";
    return true;
  }
  $("#arrival").value = code;
  $("#qrStatus").textContent = "已讀取 " + code + "，請確認後打卡。";
  $("#arrival").scrollIntoView({ block: "center" });
  return true;
}
async function scanImage(el) {
  stopScan();
  const seq = scanGeneration;
  try {
    const bitmap = await createImageBitmap(el.files[0]);
    try {
      if (
        seq === scanGeneration &&
        !readQR(bitmap, bitmap.width, bitmap.height, 1400)
      )
        throw Error();
    } finally {
      bitmap.close();
    }
  } catch {
    if (el.isConnected && seq === scanGeneration)
      $("#qrStatus").textContent = "讀取失敗，請靠近重拍或手動輸入。";
  } finally {
    el.value = "";
  }
}
async function scanLive() {
  stopScan();
  const seq = scanGeneration,
    status = $("#qrStatus"),
    video = $("#scanner video");
  status.textContent = "請允許相機權限，將關卡 QR Code 放進畫面。";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    if (seq !== scanGeneration) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    camera = stream;
    video.srcObject = stream;
    $("#scanner").hidden = false;
    await video.play();
    video.scrollIntoView({ block: "center" });
    let last = 0;
    function frame(now) {
      if (seq !== scanGeneration) return;
      try {
        if (now - last > 220 && video.readyState >= 2) {
          last = now;
          if (readQR(video, video.videoWidth, video.videoHeight, 720)) return;
        }
        scanFrame = requestAnimationFrame(frame);
      } catch {
        stopScan();
        status.textContent = "請改用照片讀取或手動輸入。";
      }
    }
    frame(0);
  } catch {
    if (seq === scanGeneration) {
      stopScan();
      status.textContent = "無法使用相機，請改用照片讀取或輸入現場代碼。";
    }
  }
}
function bonusPanel() {
  const q = TASK_CONTENT.tung;
  const last = mine("tung").at(-1),
    ck = check("tung");
  const head = `<small>驚喜任務 · 桐花平台</small><h2>${q.taskTitle}</h2><p>${q.taskDesc}</p>${last?.feedback ? "<p class='warning'>關主回覆　" + esc(last.feedback) + "</p>" : ""}`;
  if (pending.some((q) => q.stationId === "tung")) return queuePanel();
  if (last?.status === "pending")
    return modal(head + '<div class="passport">✓ 已收到合照 · 待審核</div>');
  if (ck && last && last.status !== "redo")
    return modal(
      head +
        '<div class="passport">✓ 已完成　+' +
        (ck.arrival + ck.task) +
        " 分</div>",
    );
  if (state.timer.status !== "not_started" && !allowed("tung"))
    return modal(head + "本任務暫停或已結束。");
  modal(
    head +
      `<label>比讚合照<input type="file" accept="image/*" onchange="photos=[];preview();choosePhotos(this)"></label><div id="photos" class="chips"></div><button id="send" class="primary wide" onclick="submitTask()">${last ? "補交" : "上傳"}合照，送交審核</button><p>每隊限領一次，不計入主線或支線關數。</p>`,
  );
}
