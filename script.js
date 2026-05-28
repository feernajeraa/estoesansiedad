/* ═══════════════════════════════════════════════════════
   ANXIETY EXPERIENCE — script.js
═══════════════════════════════════════════════════════ */

/* ── Utilities ─────────────────────────────────────── */
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

/* ════════════════════════════════════════════════════
   SECTION 1A — WELCOME
════════════════════════════════════════════════════ */
document.getElementById('btn-start').addEventListener('click', () => {
  show('screen-chat');
  chatStep = 0;
  updateChat();
});

/* ════════════════════════════════════════════════════
   SECTION 1B — CHAT BUBBLE
════════════════════════════════════════════════════ */
const chatLines = [
  "Estoy bajo mucho estrés...",
  "…tengo muchas tareas y siento que no he avanzado en nada…",
  "…voy a salir, siento que ya no puedo."
];
let chatStep = 0;
const chatTextEl  = document.getElementById('chat-text');
const chatCardEl  = document.getElementById('chat-card');
const btnChatNext = document.getElementById('btn-chat-next');

function updateChat() {
  chatCardEl.style.animation = 'none';
  void chatCardEl.offsetWidth;
  chatCardEl.style.animation = '';
  chatTextEl.textContent = chatLines[chatStep];
}

btnChatNext.addEventListener('click', () => {
  chatStep++;
  if (chatStep < chatLines.length) {
    updateChat();
  }
  if (chatStep >= chatLines.length - 1) {
    btnChatNext.style.opacity = '0.4';
    setTimeout(() => initVideoSection(), 800);
  }
});

/* ════════════════════════════════════════════════════
   SECTION 2 — VIDEO + DISTORTION
════════════════════════════════════════════════════ */
const stressWords = [
  "ENTREGA MAÑANA",
  "TERMINA YA",
  "ES MUCHA TAREA",
  "VAS A REPROBAR",
  "NO TE VAS A GRADUAR",
  "LO ESTÁS HACIENDO MAL"
];

let videoClicks     = 0;
const MAX_VID_CLICKS = 28;   // total clicks to go fully black
const WORDS_START    = 4;    // after this many clicks, words appear
let wordTimeout      = null;
let videoReady       = false;
let videoFinished    = false;

const povVideo      = document.getElementById('pov-video');
const ambientAudio  = document.getElementById('ambient-audio');
const videoOverlay  = document.getElementById('video-overlay');
const stressTextEl  = document.getElementById('stress-text');
const distCanvas    = document.getElementById('distort-canvas');
const distCtx       = distCanvas.getContext('2d');
const screenVideo   = document.getElementById('screen-video');

function initVideoSection() {
  show('screen-video');
  ambientAudio.volume = 0.0;
  ambientAudio.currentTime = 0;

  povVideo.load();
  povVideo.oncanplay = () => { videoReady = true; };

  screenVideo.addEventListener('click', handleVideoClick);
}

function handleVideoClick() {
  if (videoFinished) return;

  // First click → play video + audio
  if (videoClicks === 0) {
    povVideo.play().catch(() => {});
    ambientAudio.play().catch(() => {});
    enableDistortCanvas();
  }

  videoClicks++;

  const progress = Math.min(videoClicks / MAX_VID_CLICKS, 1);

  // Darken overlay
  const darkness = Math.pow(progress, 1.4);
  videoOverlay.style.background = `rgba(0,0,0,${darkness})`;

  // Ambient volume 0 → 1
  ambientAudio.volume = Math.min(progress * 1.2, 1);

  // Distortion intensity
  applyDistortion(progress);

  // Show stress words
  if (videoClicks >= WORDS_START && videoClicks <= MAX_VID_CLICKS - 2) {
    showStressWord(progress);
  }

  // Final black → next section
  if (progress >= 1) {
    videoFinished = true;
    screenVideo.removeEventListener('click', handleVideoClick);
    setTimeout(() => {
      ambientAudio.pause();
      show('screen-black');
    }, 600);
  }
}

/* ── Canvas distortion ── */
let distortAnimId = null;
function enableDistortCanvas() {
  distCanvas.style.display = 'block';
  function drawDistorted() {
    distCanvas.width  = povVideo.videoWidth  || distCanvas.offsetWidth;
    distCanvas.height = povVideo.videoHeight || distCanvas.offsetHeight;

    const t = videoClicks / MAX_VID_CLICKS;
    const amp = t * 18;

    distCtx.drawImage(povVideo, 0, 0, distCanvas.width, distCanvas.height);

    if (amp > 1) {
      const imageData = distCtx.getImageData(0, 0, distCanvas.width, distCanvas.height);
      const data = imageData.data;
      const w = distCanvas.width, h = distCanvas.height;
      const copy = new Uint8ClampedArray(data);

      for (let y = 0; y < h; y++) {
        const wave = Math.sin(y * 0.04 + Date.now() * 0.003) * amp;
        for (let x = 0; x < w; x++) {
          const srcX = Math.min(Math.max(Math.round(x + wave), 0), w - 1);
          const srcY = Math.min(Math.max(Math.round(y + wave * 0.3), 0), h - 1);
          const dstIdx = (y * w + x) * 4;
          const srcIdx = (srcY * w + srcX) * 4;
          data[dstIdx]     = copy[srcIdx];
          data[dstIdx + 1] = copy[srcIdx + 1];
          data[dstIdx + 2] = copy[srcIdx + 2];
        }
      }

      // Red channel shift
      if (t > 0.3) {
        const shift = Math.round(t * 12);
        for (let i = 0; i < data.length; i += 4) {
          const srcI = Math.min(i + shift * 4, data.length - 4);
          data[i] = copy[srcI]; // red channel shifted
        }
      }

      distCtx.putImageData(imageData, 0, 0);
    }

    // CSS filters
    const contrast   = 1 + videoClicks / MAX_VID_CLICKS * 2.5;
    const saturate   = 1 + videoClicks / MAX_VID_CLICKS * 3;
    const brightness = 1 - videoClicks / MAX_VID_CLICKS * 0.5;
    const hueRot     = videoClicks * 3;
    distCanvas.style.filter = `contrast(${contrast}) saturate(${saturate}) brightness(${brightness}) hue-rotate(${hueRot}deg)`;

    distortAnimId = requestAnimationFrame(drawDistorted);
  }
  drawDistorted();
}

function applyDistortion(progress) { /* handled by RAF loop */ }

/* ── Stress word display ── */
function showStressWord(progress) {
  clearTimeout(wordTimeout);
  const word = stressWords[Math.floor(Math.random() * stressWords.length)];
  const size = 1.4 + progress * 5;

  stressTextEl.textContent = word;
  stressTextEl.style.fontSize = `clamp(1.2rem, ${size}vw, ${size * 1.2}rem)`;
  stressTextEl.style.top  = (15 + Math.random() * 60) + '%';
  stressTextEl.style.left = (5  + Math.random() * 60) + '%';

  const redVal = Math.floor(200 + progress * 55);
  stressTextEl.style.color = `rgb(${redVal},${Math.floor(20 - progress*20)},${Math.floor(20 - progress*20)})`;
  stressTextEl.style.textShadow = `0 0 ${20 + progress*40}px rgba(255,0,0,${0.4 + progress*0.6})`;
  stressTextEl.style.opacity = '1';

  wordTimeout = setTimeout(() => { stressTextEl.style.opacity = '0'; }, 700 - progress * 400);
}

/* ════════════════════════════════════════════════════
   SECTION 3A — BLACK SCREEN
════════════════════════════════════════════════════ */
document.getElementById('btn-go-assignments').addEventListener('click', () => {
  startDualWindows();
});

/* ════════════════════════════════════════════════════
   SECTION 3B — DUAL WINDOWS
════════════════════════════════════════════════════ */
const tasks = [
  { name: "PROYECTO FINAL",       delay: 0     },
  { name: "REPORTE FINAL",        delay: 2000  },
  { name: "PRESENTACIÓN FINAL",   delay: 4000  },
  { name: "PROYECTO DE TITULACIÓN", delay: 6000 }
];

let taskIndex       = 0;
let camDistortLevel = 0;
let camStream       = null;
let camAnimId       = null;
let camCanvasActive = false;

const taskListEl    = document.getElementById('task-list');
const taskEmptyEl   = document.getElementById('task-empty');
const notifPopup    = document.getElementById('notif-popup');
const btnNotifOk    = document.getElementById('btn-notif-ok');
const exitBubble    = document.getElementById('exit-bubble-wrap');
const btnYesExit    = document.getElementById('btn-yes-exit');
const btnNoExit     = document.getElementById('btn-no-exit');
const camVideo      = document.getElementById('cam-video');
const camCanvas     = document.getElementById('cam-canvas');
const camCtx        = camCanvas.getContext('2d');

function startDualWindows() {
  show('screen-tasks');
  taskIndex = 0;
  taskListEl.innerHTML = '';
  taskEmptyEl.style.display = 'block';
  notifPopup.style.display = 'none';
  exitBubble.style.display = 'none';
  camDistortLevel = 0;
  camCanvasActive = false;

  // Start camera
  startCamera();

  // Queue task notifications
  tasks.forEach((t, i) => {
    setTimeout(() => showNotification(i), t.delay + 800);
  });
}

function startCamera() {
  navigator.mediaDevices.getUserMedia({ video: true, audio: false })
    .then(stream => {
      camStream = stream;
      camVideo.srcObject = stream;
      camVideo.play().catch(() => {});
    })
    .catch(() => {
      // camera not available – silently skip
    });
}

function showNotification(index) {
  notifPopup.style.display = 'flex';
  notifPopup.style.animation = 'none';
  void notifPopup.offsetWidth;
  notifPopup.style.animation = 'popIn 0.4s cubic-bezier(0.34,1.56,0.64,1)';

  btnNotifOk.onclick = () => {
    notifPopup.style.display = 'none';
    addTask(tasks[index].name);
    distortCamera();
    taskIndex++;

    if (taskIndex >= tasks.length) {
      setTimeout(showExitBubble, 1200);
    }
  };
}

function addTask(name) {
  taskEmptyEl.style.display = 'none';
  const li = document.createElement('li');
  li.className = 'task-item';
  li.textContent = name;
  taskListEl.appendChild(li);
}

/* ── Camera distortion ── */
function distortCamera() {
  camDistortLevel++;

  if (!camStream) return;

  if (!camCanvasActive) {
    camCanvasActive = true;
    camCanvas.style.display = 'block';
    camVideo.style.display   = 'none';
    renderCamDistorted();
  }
}

function renderCamDistorted() {
  const w = camCanvas.offsetWidth  || 400;
  const h = camCanvas.offsetHeight || 320;
  camCanvas.width  = w;
  camCanvas.height = h;

  function draw() {
    if (!camVideo.videoWidth) { camAnimId = requestAnimationFrame(draw); return; }

    // Draw base frame
    camCtx.drawImage(camVideo, 0, 0, w, h);

    const level = camDistortLevel;
    const t     = level / tasks.length;  // 0 → 1

    if (level >= 1) {
      const imageData = camCtx.getImageData(0, 0, w, h);
      const data      = imageData.data;
      const copy      = new Uint8ClampedArray(data);

      // Melt / drip effect: shift rows downward randomly
      const meltAmp = t * 40;
      for (let y = h - 1; y >= 0; y--) {
        const drip = Math.round(Math.sin(y * 0.08 + Date.now() * 0.001) * meltAmp + t * 8);
        const srcY = Math.max(y - drip, 0);
        for (let x = 0; x < w; x++) {
          const dstI = (y * w + x) * 4;
          const srcI = (srcY * w + x) * 4;
          data[dstI]     = copy[srcI];
          data[dstI + 1] = copy[srcI + 1];
          data[dstI + 2] = copy[srcI + 2];
        }
      }

      // Red tint
      for (let i = 0; i < data.length; i += 4) {
        data[i]     = Math.min(data[i]     + t * 80, 255);
        data[i + 1] = Math.max(data[i + 1] - t * 60, 0);
        data[i + 2] = Math.max(data[i + 2] - t * 60, 0);
      }

      // Pixel-block glitch
      if (level >= 2) {
        const blockSize = Math.floor(t * 20) + 4;
        for (let by = 0; by < h; by += blockSize) {
          if (Math.random() < t * 0.4) {
            const srcRow = Math.floor(Math.random() * h);
            for (let bx = 0; bx < w; bx++) {
              const dstI = (by * w + bx) * 4;
              const srcI = (srcRow * w + bx) * 4;
              data[dstI]     = copy[srcI];
              data[dstI + 1] = copy[srcI + 1];
              data[dstI + 2] = copy[srcI + 2];
            }
          }
        }
      }

      camCtx.putImageData(imageData, 0, 0);
    }

    // CSS filter layering
    const contrastVal   = 1 + t * 2;
    const saturateVal   = 1 + t * 4;
    const brightnessVal = Math.max(1 - t * 0.4, 0.5);
    camCanvas.style.filter = `contrast(${contrastVal}) saturate(${saturateVal}) brightness(${brightnessVal})`;

    camAnimId = requestAnimationFrame(draw);
  }

  draw();
}

/* ── Exit bubble ── */
function showExitBubble() {
  exitBubble.style.display = 'flex';
}

btnYesExit.addEventListener('click', () => {
  stopCamera();
  show('screen-anxiety');
  startAnxietyCards();
});

btnNoExit.addEventListener('click', () => {
  exitBubble.style.display = 'none';
  // Repeat the third section cycle
  stopCamera();
  if (camAnimId) cancelAnimationFrame(camAnimId);
  startDualWindows();
});

function stopCamera() {
  if (camStream) {
    camStream.getTracks().forEach(t => t.stop());
    camStream = null;
  }
  if (camAnimId) { cancelAnimationFrame(camAnimId); camAnimId = null; }
  camCanvas.style.display = 'none';
  camVideo.style.display  = 'block';
  camCanvasActive = false;
}

/* ════════════════════════════════════════════════════
   SECTION 4 — ANXIETY CARDS
════════════════════════════════════════════════════ */
const anxietyCard    = document.getElementById('anxiety-card');
const btnAnxietyNext = document.getElementById('btn-anxiety-next');

const anxietySteps = [
  {
    type: 'intro',
    text: 'Esa sensación de que "esto no me está pasando a mí" o de estar viendo una película de terror desde fuera de tu propio cuerpo...'
  },
  {
    type: 'titled',
    title: 'La despersonalización',
    desc: 'No es que falte oxígeno, es que el cuerpo está tan saturado de adrenalina que olvida cómo procesar la calma.'
  },
  {
    type: 'titled',
    title: 'El hambre de aire',
    desc: 'A menudo, el miedo más grande después de un ataque no es el ataque en sí, sino el pánico a que el pánico regrese.'
  },
  {
    type: 'final',
    title: 'ESTO ES LA ANSIEDAD'
  }
];

let anxietyStep = 0;

function startAnxietyCards() {
  anxietyStep = 0;
  renderAnxietyCard();
  btnAnxietyNext.style.display = 'flex';
}

function renderAnxietyCard() {
  const step = anxietySteps[anxietyStep];
  anxietyCard.innerHTML = '';

  if (step.type === 'intro') {
    const p = document.createElement('p');
    p.className = 'card-intro';
    p.textContent = step.text;
    anxietyCard.appendChild(p);

  } else if (step.type === 'titled') {
    const h = document.createElement('h2');
    h.className = 'card-title';
    h.textContent = step.title;
    const p = document.createElement('p');
    p.className = 'card-desc';
    p.textContent = step.desc;
    anxietyCard.appendChild(h);
    anxietyCard.appendChild(p);

  } else if (step.type === 'final') {
    const h = document.createElement('h1');
    h.className = 'card-title red-title';
    h.textContent = step.title;
    anxietyCard.appendChild(h);
    btnAnxietyNext.style.display = 'none';

    // After 3 seconds → back to start
    setTimeout(resetToStart, 3200);
    return;
  }

  // Animate in
  anxietyCard.style.animation = 'none';
  void anxietyCard.offsetWidth;
  anxietyCard.style.animation = 'fadeIn 0.6s ease';
}

btnAnxietyNext.addEventListener('click', () => {
  anxietyStep++;
  if (anxietyStep < anxietySteps.length) {
    renderAnxietyCard();
  }
});

/* ════════════════════════════════════════════════════
   RESET
════════════════════════════════════════════════════ */
function resetToStart() {
  // Reset video state
  videoClicks   = 0;
  videoFinished = false;
  if (distortAnimId) { cancelAnimationFrame(distortAnimId); distortAnimId = null; }
  distCanvas.style.display = 'none';
  videoOverlay.style.background = 'rgba(0,0,0,0)';
  stressTextEl.style.opacity = '0';
  povVideo.pause();
  povVideo.currentTime = 0;
  ambientAudio.pause();
  ambientAudio.currentTime = 0;
  screenVideo.removeEventListener('click', handleVideoClick);

  // Reset chat
  chatStep = 0;
  btnChatNext.style.opacity = '1';

  show('screen-welcome');
}