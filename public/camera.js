(function () {
  const $ = (id) => document.getElementById(id);
  const input = $('photo'), detectBtn = $('detect'), statusEl = $('status'), fileName = $('file-name');
  if (!input || !detectBtn || !statusEl || !fileName) return;

  // styles for the camera buttons (kept here so no CSS edit is needed)
  const style = document.createElement('style');
  style.textContent =
    '.camera-controls{display:flex;flex-direction:column;gap:8px;margin-top:6px}' +
    '.camrow{display:flex;gap:8px;flex-wrap:wrap}' +
    '.camera-controls .secondary{flex:1;padding:11px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.18);' +
    'background:rgba(255,255,255,.08);color:inherit;font:inherit;font-weight:600;cursor:pointer}' +
    '.camera-controls .secondary:hover{background:rgba(124,92,255,.3)}' +
    '.camera-controls [hidden]{display:none!important}';
  document.head.appendChild(style);

  const box = document.createElement('div');
  box.className = 'camera-controls';
  box.innerHTML =
    '<p class="label">Live camera</p>' +
    '<div class="camrow">' +
    '<button type="button" id="cam-toggle" class="secondary">Start live camera</button>' +
    '<button type="button" id="cam-flip" class="secondary" hidden>Switch camera</button>' +
    '</div>' +
    '<p class="small" id="cam-note">Uses your device camera. Nothing is uploaded.</p>';
  fileName.insertAdjacentElement('afterend', box);

  const toggle = $('cam-toggle'), flip = $('cam-flip'), note = $('cam-note');
  const video = document.createElement('video');
  video.setAttribute('playsinline', '');
  video.muted = true;
  video.autoplay = true;
  Object.assign(video.style, { position: 'fixed', left: '0', top: '0', width: '2px', height: '2px', opacity: '0', pointerEvents: 'none' });
  document.body.appendChild(video);
  const grab = document.createElement('canvas');

  let stream = null, running = false, facing = 'environment';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function waitFor(test, timeout) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) { if (test()) return true; await sleep(60); }
    return false;
  }

  async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      note.textContent = 'This browser cannot use the camera. Open the site over https or localhost.';
      return false;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
    } catch (e) {
      note.textContent = 'Camera blocked or not found (' + e.name + '). Allow camera access and try again.';
      return false;
    }
    video.srcObject = stream;
    await video.play();
    return true;
  }

  function closeCamera() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  }

  async function oneFrame() {
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return;
    const scale = Math.min(1, 640 / Math.max(vw, vh));
    grab.width = Math.round(vw * scale);
    grab.height = Math.round(vh * scale);
    grab.getContext('2d').drawImage(video, 0, 0, grab.width, grab.height);
    const blob = await new Promise((r) => grab.toBlob(r, 'image/jpeg', 0.85));
    if (!blob) return;
    const dt = new DataTransfer();
    dt.items.add(new File([blob], 'camera.jpg', { type: 'image/jpeg' }));
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await sleep(150);
    await waitFor(() => !detectBtn.disabled, 4000);
    const before = statusEl.textContent;
    detectBtn.click();
    await waitFor(() => statusEl.textContent !== before || detectBtn.disabled, 1500);
    await waitFor(() => !detectBtn.disabled && !/running|detecting|loading|working|wait/i.test(statusEl.textContent), 20000);
  }

  async function loop() {
    await waitFor(() => !detectBtn.disabled || input.files.length || statusEl.textContent.length > 0, 30000);
    while (running) {
      try { await oneFrame(); } catch (e) { console.error(e); }
      await sleep(200);
    }
  }

  async function start() {
    note.textContent = 'Starting camera…';
    if (!(await openCamera())) return;
    running = true;
    toggle.textContent = 'Stop live camera';
    flip.hidden = false;
    note.textContent = 'Live detection is running. Change the detector or threshold at any time.';
    loop();
  }

  function stop() {
    running = false;
    closeCamera();
    toggle.textContent = 'Start live camera';
    flip.hidden = true;
    note.textContent = 'Camera stopped.';
  }

  toggle.addEventListener('click', () => (running ? stop() : start()));
  flip.addEventListener('click', async () => {
    facing = facing === 'environment' ? 'user' : 'environment';
    closeCamera();
    if (!(await openCamera())) stop();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop(); });
})();