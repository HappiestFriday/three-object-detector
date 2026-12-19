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
    '.camera-controls .secondary:disabled{opacity:.6;cursor:wait}' +
    '.camera-controls [hidden]{display:none!important}';
  document.head.appendChild(style);

  const box = document.createElement('div');
  box.className = 'camera-controls';
  box.innerHTML =
    '<p class="label">Live camera</p>' +
    '<div class="camrow">' +
    '<button type="button" id="cam-toggle" class="secondary">Start live camera</button>' +
    '<button type="button" id="cam-flip" class="secondary" hidden>Switch camera</button>' +
    '<button type="button" id="cam-save" class="secondary" hidden>Save detection</button>' +
    '</div>' +
    '<p class="small" id="cam-note">Uses your device camera. Nothing is uploaded.</p>';
  const slot = document.getElementById('live-slot');
  if (slot) slot.appendChild(box); else fileName.insertAdjacentElement('afterend', box);

  const toggle = $('cam-toggle'), flip = $('cam-flip'), save = $('cam-save'), note = $('cam-note');
  const video = document.createElement('video');
  video.setAttribute('playsinline', '');
  video.muted = true;
  video.autoplay = true;
  Object.assign(video.style, { position: 'fixed', left: '0', top: '0', width: '2px', height: '2px', opacity: '0', pointerEvents: 'none' });
  document.body.appendChild(video);
  const grab = document.createElement('canvas');

  let stream = null, running = false, facing = 'environment';
  let starting = false, cancelStart = false;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      note.textContent = 'This browser cannot use the camera. Open the site over https or localhost.';
      return false;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 640 }, height: { ideal: 480 } },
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

  let lastMs = 0;
  async function oneFrame() {
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return;
    const scale = Math.min(1, 640 / Math.max(vw, vh));
    grab.width = Math.round(vw * scale);
    grab.height = Math.round(vh * scale);
    grab.getContext('2d').drawImage(video, 0, 0, grab.width, grab.height);
    const conf = Lab.confidence(), sel = Lab.selection();
    const boxes = [], t0 = performance.now();
    for (const model of sel) boxes.push(...await Detector.run(grab, model, conf));
    if (!running) return;
    lastMs = performance.now() - t0;
    boxes.sort((a, b) => b.score - a.score);
    Lab.last = { boxes, sel, conf, ms: lastMs };
    Lab.show(boxes, grab);
  }

  async function loop() {
    let fps = 0;
    while (running) {
      const t0 = performance.now();
      try { await oneFrame(); } catch (e) { console.error(e); Lab.status('Live detection failed: ' + e.message); await sleep(500); }
      const now = 1000 / Math.max(1, performance.now() - t0);
      fps = fps ? fps * 0.8 + now * 0.2 : now;
      if (running) Lab.status('Live: ' + fps.toFixed(1) + ' FPS · ' + Math.round(lastMs) + ' ms');
      await new Promise((r) => requestAnimationFrame(r));
    }
  }

  // Loads the selected model(s) one at a time (so each gets the full bandwidth),
  // shows progress, and only then turns the camera on. The button is locked while
  // loading so a second click cannot open a second camera stream.
  async function start() {
    if (starting || running) return;
    starting = true;
    cancelStart = false;
    toggle.disabled = true;
    try {
      const sel = Lab.selection();
      for (let i = 0; i < sel.length; i++) {
        note.textContent = 'Loading model ' + (i + 1) + ' of ' + sel.length +
          ' (' + (sel[i].title || sel[i].id) + '). First time only, this can take a while on slow internet.';
        await Detector.warm(sel[i]);
        if (cancelStart) { note.textContent = 'Start cancelled.'; return; }
      }
      note.textContent = 'Starting camera…';
      if (!(await openCamera())) return;
      if (cancelStart) { closeCamera(); note.textContent = 'Start cancelled.'; return; }
      Lab.startLive();
      running = true;
      toggle.textContent = 'Stop live camera';
      flip.hidden = false;
      save.hidden = false;
      note.textContent = 'Live detection is running. Change the detector or threshold at any time.';
      loop();
    } catch (e) {
      console.error(e);
      note.textContent = 'Could not load the model: ' + e.message;
      closeCamera();
    } finally {
      starting = false;
      toggle.disabled = false;
    }
  }

  function stop(quiet) {
    cancelStart = true;
    running = false;
    closeCamera();
    toggle.textContent = 'Start live camera';
    flip.hidden = true;
    save.hidden = true;
    note.textContent = 'Camera stopped.';
    if (quiet !== true) Lab.setMode('live');
  }

  save.addEventListener('click', async () => {
    const l = Lab.last;
    if (!l) { note.textContent = 'Nothing to save yet.'; return; }
    save.disabled = true;
    const err = await Lab.save('live', l.sel, l.conf, l.boxes, l.ms);
    note.textContent = err ? 'Could not save: ' + (err.message || err) : 'Saved to history.';
    save.disabled = false;
  });
  toggle.addEventListener('click', () => (running ? stop() : start()));
  document.addEventListener('modechange', (e) => {
    if (e.detail !== 'live') {
      if (running) stop(true);
      else if (starting) cancelStart = true;
    }
  });
  flip.addEventListener('click', async () => {
    facing = facing === 'environment' ? 'user' : 'environment';
    closeCamera();
    if (!(await openCamera())) stop();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop(); });
})();
