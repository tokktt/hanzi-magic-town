// View & interactive controller for Hanzi Magic Town (汉字魔法小镇)
// Paper-cut theatre stage, touch/mouse drag & tap, Web Speech Chinese TTS,
// Web Audio SFX, and Ebbinghaus spaced-repetition integration.
(async function () {
  const t = await window.GAI18n;
  const K = window.GAKernel(window.GAME_RULES);
  const EB = window.EbbinghausEngine;
  const BANK = window.HANZI_BANK || [];
  const params = new URLSearchParams(location.search);
  const FAST = params.has('fast');

  const canvas = document.getElementById('stage');
  const g = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const role = (name) => css.getPropertyValue(`--ga-${name}`).trim() || '#382d31';

  const hotspots = document.getElementById('hotspots');
  const bubbles = document.getElementById('bubbles');
  const hudProgress = document.getElementById('hud-progress');
  const hudModeBadge = document.getElementById('hud-mode-badge');
  const hudActions = document.getElementById('hud-actions');
  const stickerTray = document.getElementById('sticker-tray');
  const ceremony = document.getElementById('ceremony');
  const dropzoneEl = document.getElementById('magic-dropzone');

  const levelTabs = document.getElementById('level-tabs');
  const themeSelect = document.getElementById('theme-select');
  const btnReview = document.getElementById('btn-review');
  const dueCountEl = document.getElementById('due-count');
  const btnDashboard = document.getElementById('btn-dashboard');
  const btnPinyin = document.getElementById('btn-pinyin');
  const voiceSelect = document.getElementById('voice-select');
  const btnSpeed = document.getElementById('btn-speed');
  const speedPopover = document.getElementById('speed-popover');
  const speedSlider = document.getElementById('speed-slider');
  const speedValue = document.getElementById('speed-value');
  const btnSpeak = document.getElementById('btn-speak');
  const btnMute = document.getElementById('mute');

  const modal = document.getElementById('ebbinghaus-modal');
  const modalClose = document.getElementById('modal-close');
  const ebSummary = document.getElementById('eb-summary');
  const ebCurveBars = document.getElementById('eb-curve-bars');
  const btnStartReviewModal = document.getElementById('btn-start-review-modal');
  const btnSimDay = document.getElementById('btn-sim-day');
  const btnResetEb = document.getElementById('btn-reset-eb');
  const atlasLevelFilter = document.getElementById('atlas-level-filter');
  const atlasSearch = document.getElementById('atlas-search');
  const atlasGrid = document.getElementById('atlas-grid');

  // Load paper-cut-theatre pack art
  const imgGrove = new Image();
  imgGrove.src = 'assets/style-paper-cut-theatre/grove.png';
  const imgTree = new Image();
  imgTree.src = 'assets/style-paper-cut-theatre/tree.png';

  // Persistent UI preferences
  let activeLevel = 1;
  let activeTheme = 'all';
  let activeMode = 'adventure'; // 'adventure' | 'review'
  let showPinyin = true;
  let muted = false;
  let roundCounter = Number(params.get('seed')) || 1;

  // Magic burst particles for joyful feedback
  const particles = [];
  let stagePulse = 0;

  // Audio: Web Audio API gentle SFX + Web Speech API Chinese TTS
  let audioCtx = null;
  function playTone(freqs, dur = 0.14) {
    if (muted || FAST) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      freqs.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + dur + 0.02);
      });
    } catch { /* ignore autoplay restrictions */ }
  }

  function speakCurrentPrompt() {
    const item = K.S && K.S.targetItem;
    if (!item) return;
    if (window.HanziVoice) {
      window.HanziVoice.speakItem(item, { muted, fast: FAST, includeWord: true });
      const nextItem = K.S.deck && K.S.deck[K.S.deckIndex + 1];
      if (!FAST && nextItem) window.HanziVoice.prefetchItem(nextItem);
    }
  }

  // World coordinates & responsive camera
  const WORLD = { w: 1600, h: 900 };
  const STAGE_CENTER = { x: 800, y: 365, r: 155 };
  const cam = { s: 1, ox: 0, oy: 0, W: 0, H: 0 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cam.W = innerWidth;
    cam.H = innerHeight;
    canvas.width = Math.round(cam.W * dpr);
    canvas.height = Math.round(cam.H * dpr);
    canvas.style.width = `${cam.W}px`;
    canvas.style.height = `${cam.H}px`;
    cam.s = Math.min(cam.W / WORLD.w, cam.H / WORLD.h);
    cam.ox = (cam.W - WORLD.w * cam.s) / 2;
    cam.oy = (cam.H - WORLD.h * cam.s) / 2;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const toScreen = (x, y) => ({ x: cam.ox + x * cam.s, y: cam.oy + y * cam.s });

  function spawnMagicBurst(wx, wy, color = '#f59e0b') {
    stagePulse = 1;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 2.5 + Math.random() * 5.5;
      particles.push({
        x: wx, y: wy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.5,
        r: 6 + Math.random() * 10,
        life: 1,
        color: i % 3 === 0 ? '#a1432f' : i % 3 === 1 ? '#f59e0b' : color,
      });
    }
  }

  // Populate theme dropdown
  const THEMES = [
    'all', 'nature', 'animals', 'food', 'body', 'numbers',
    'colors', 'actions', 'home', 'travel', 'feelings', 'school', 'world',
  ];
  function populateThemes() {
    themeSelect.innerHTML = '';
    for (const id of THEMES) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = t(`theme.${id}`);
      if (id === activeTheme) opt.selected = true;
      themeSelect.appendChild(opt);
    }
  }

  function startConfiguredRound(seedIncrement = true) {
    if (seedIncrement) roundCounter += 1;
    const deck = EB && BANK.length
      ? EB.selectRoundDeck(BANK, {
          level: activeLevel,
          theme: activeTheme,
          mode: activeMode,
          count: 6,
          seed: roundCounter,
        })
      : null;

    window.__HANZI_CONFIG__ = {
      level: activeLevel,
      theme: activeTheme,
      mode: activeMode,
      target: 6,
      maxMistakes: 4,
      deck,
    };
    K.api.reset(roundCounter);
    updateDueBadge();
    if (document.documentElement.dataset.gaState === 'playing') {
      speakCurrentPrompt();
    }
  }

  function updateDueBadge() {
    if (!EB || !BANK.length) return;
    const stats = EB.getStats(BANK);
    dueCountEl.textContent = String(stats.totalDue);
  }

  // Drawing the layered paper-cut theatre world
  function drawPaperHill(yBase, amp, freq, phase, color, shadowColor) {
    const xMin = -1400;
    const xMax = WORLD.w + 1400;
    const yBottom = WORLD.h + 2600;
    g.save();
    g.fillStyle = shadowColor;
    g.beginPath();
    g.moveTo(xMin, yBottom);
    for (let x = xMin; x <= xMax; x += 40) {
      const y = yBase + Math.sin(x * freq + phase) * amp - 6;
      g.lineTo(x, y);
    }
    g.lineTo(xMax, yBottom);
    g.closePath();
    g.fill();

    g.fillStyle = color;
    g.beginPath();
    g.moveTo(xMin, yBottom);
    for (let x = xMin; x <= xMax; x += 40) {
      const y = yBase + Math.sin(x * freq + phase) * amp;
      g.lineTo(x, y);
    }
    g.lineTo(xMax, yBottom);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawCloud(cx, cy, scale) {
    g.save();
    g.translate(cx, cy);
    g.scale(scale, scale);
    g.fillStyle = 'rgba(255, 250, 238, 0.92)';
    g.shadowColor = 'rgba(56, 45, 49, 0.12)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 6;
    g.beginPath();
    g.arc(0, 0, 34, 0, Math.PI * 2);
    g.arc(34, -10, 42, 0, Math.PI * 2);
    g.arc(72, 0, 32, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawLantern(x, y, now, swayOffset) {
    const sway = Math.sin(now / 700 + swayOffset) * 0.08;
    g.save();
    g.translate(x, y);
    g.rotate(sway);
    g.strokeStyle = '#6b4226';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -50); g.lineTo(0, 0); g.stroke();
    g.fillStyle = '#a1432f';
    g.beginPath(); g.ellipse(0, 26, 22, 28, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd166';
    g.beginPath(); g.ellipse(0, 26, 10, 24, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#382d31';
    g.fillRect(-10, -2, 20, 6);
    g.fillRect(-10, 50, 20, 6);
    g.restore();
  }

  function drawOwlGuide(c, now) {
    const bob = Math.sin(now / 420) * 5;
    g.save();
    g.translate(c.x, c.y + bob);
    // Ground shadow
    g.fillStyle = 'rgba(56, 45, 49, 0.18)';
    g.beginPath(); g.ellipse(0, 86 - bob, 58, 16, 0, 0, Math.PI * 2); g.fill();
    // Paper-cut Owl body
    g.fillStyle = '#863c43';
    g.beginPath(); g.ellipse(0, 12, 54, 66, 0, 0, Math.PI * 2); g.fill();
    // Belly
    g.fillStyle = '#f7e6c3';
    g.beginPath(); g.ellipse(0, 26, 36, 42, 0, 0, Math.PI * 2); g.fill();
    // Ears
    g.fillStyle = '#863c43';
    g.beginPath(); g.moveTo(-42, -32); g.lineTo(-22, -62); g.lineTo(-8, -40); g.fill();
    g.beginPath(); g.moveTo(42, -32); g.lineTo(22, -62); g.lineTo(8, -40); g.fill();
    // Eyes
    g.fillStyle = '#fff9ec';
    g.beginPath(); g.arc(-18, -14, 17, 0, Math.PI * 2); g.arc(18, -14, 17, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#26242e';
    g.beginPath(); g.arc(-16, -14, 8, 0, Math.PI * 2); g.arc(20, -14, 8, 0, Math.PI * 2); g.fill();
    // Beak
    g.fillStyle = '#f59e0b';
    g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.lineTo(0, 14); g.closePath(); g.fill();
    g.restore();
  }

  function drawMagicStage(S, now) {
    const item = S.targetItem;
    if (!item) return;
    const pulse = 1 + Math.sin(now / 520) * 0.02 + stagePulse * 0.09;
    stagePulse *= 0.9;

    g.save();
    g.translate(STAGE_CENTER.x, STAGE_CENTER.y);
    g.scale(pulse, pulse);

    // Outer paper-cut theatre arch glow
    const grd = g.createRadialGradient(0, 0, 40, 0, 0, 195);
    grd.addColorStop(0, 'rgba(255, 240, 204, 0.95)');
    grd.addColorStop(0.7, 'rgba(247, 230, 195, 0.6)');
    grd.addColorStop(1, 'rgba(247, 230, 195, 0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(0, 0, 195, 0, Math.PI * 2); g.fill();

    // Paper medallion
    g.fillStyle = '#fffdf6';
    g.strokeStyle = item.isReview ? '#d97706' : '#a1432f';
    g.lineWidth = 7;
    g.shadowColor = 'rgba(56, 45, 49, 0.22)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 10;
    g.beginPath(); g.arc(0, 0, 146, 0, Math.PI * 2); g.fill();
    g.stroke();
    g.shadowColor = 'transparent';

    // Dynamic/static paper-cut storybook visual (replaces generic emoji with crisp animated or static vector art)
    if (window.HanziVisuals) {
      window.HanziVisuals.drawScene(g, item, now, FAST);
    } else {
      g.font = '102px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(item.emoji || '✨', 0, -24);
    }

    // Word clue pill with blank for target char (so child reads the picture + word context!)
    const maskedWord = item.word.includes(item.ch)
      ? item.word.replace(item.ch, '（？）')
      : item.word;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#382d31';
    g.font = '700 32px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText(maskedWord, 0, 68);

    // Pinyin hint if enabled or hintActive
    if (showPinyin || S.hintActive) {
      g.fillStyle = '#a1432f';
      g.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText(item.py, 0, 108);
    }

    // Ebbinghaus review ribbon on medallion if this card is a review item
    if (item.isReview) {
      g.fillStyle = '#d97706';
      g.beginPath(); g.roundRect(-78, -162, 156, 34, 17); g.fill();
      g.fillStyle = '#fff9ec';
      g.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText(t('badge.reviewCard'), 0, -144);
    }
    g.restore();

    // Update dropzone screen bounds for drag-and-drop
    const sc = toScreen(STAGE_CENTER.x, STAGE_CENTER.y);
    const sr = STAGE_CENTER.r * cam.s;
    Object.assign(dropzoneEl.style, {
      left: `${sc.x - sr}px`,
      top: `${sc.y - sr}px`,
      width: `${sr * 2}px`,
      height: `${sr * 2}px`,
    });
  }

  function drawWorld(now) {
    // Sky backdrop (top) + seamless green earth backdrop (bottom) so tall portrait screens never show a tan seam
    const skyGrd = g.createLinearGradient(0, 0, 0, cam.H);
    skyGrd.addColorStop(0, '#f3dcb3');
    skyGrd.addColorStop(0.55, '#f7e6c3');
    skyGrd.addColorStop(1, '#e8cfa4');
    g.fillStyle = skyGrd;
    g.fillRect(0, 0, cam.W, cam.H);

    g.save();
    g.translate(cam.ox, cam.oy);
    g.scale(cam.s, cam.s);

    // Drifting paper clouds (position slightly higher on tall portrait viewports)
    const topShift = cam.oy > 60 ? -Math.min(180, (cam.oy / cam.s) * 0.45) : 0;
    const drift = (now * 0.015) % 1900;
    drawCloud((drift - 200), 150 + topShift, 0.95);
    drawCloud(((drift + 750) % 1900) - 200, 120 + topShift, 0.78);
    drawCloud(((drift + 1350) % 1900) - 200, 175 + topShift, 0.85);

    // Hanging paper lanterns
    drawLantern(150, 152 + topShift * 0.6, now, 0);
    drawLantern(1450, 152 + topShift * 0.6, now, 2.2);

    // Layered paper-cut hills
    drawPaperHill(535, 34, 0.004, 0.5, '#c9ab7f', 'rgba(56,45,49,0.08)');
    drawPaperHill(585, 26, 0.005, 2.1, '#7a9176', 'rgba(56,45,49,0.12)');
    drawPaperHill(640, 18, 0.0045, 4.0, '#4f6555', 'rgba(56,45,49,0.15)');

    // Style-pack grove & tree art
    if (imgGrove.complete && imgGrove.naturalWidth > 0) {
      g.drawImage(imgGrove, 1180, 355, 290, 270);
    }
    if (imgTree.complete && imgTree.naturalWidth > 0) {
      g.drawImage(imgTree, 60, 390, 160, 220);
    }

    // Wooden theatre bench for Hanzi cards
    g.fillStyle = '#8c5a3c';
    g.beginPath(); g.roundRect(140, 585, 1320, 225, 28); g.fill();
    g.fillStyle = '#b78961';
    g.beginPath(); g.roundRect(156, 598, 1288, 198, 22); g.fill();

    const S = K.S;
    if (S) {
      drawOwlGuide(S.keeper, now);
      drawMagicStage(S, now);
    }

    // Magic particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.life -= 0.025;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, p.life);
      g.fillStyle = p.color;
      g.beginPath(); g.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }

    g.restore();
    drawEnding();
  }

  function drawEnding() {
    const st = K.api.status();
    if (st === 'playing') return;
    if (st === 'won') {
      const grd = g.createRadialGradient(cam.W / 2, cam.H * 0.42, 10, cam.W / 2, cam.H * 0.42, cam.W * 0.65);
      grd.addColorStop(0, 'rgba(255, 240, 204, 0.9)');
      grd.addColorStop(1, 'rgba(255, 240, 204, 0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, cam.W, cam.H);
      g.fillStyle = '#f59e0b';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const sx = cam.W / 2 + Math.cos(a) * cam.H * 0.28;
        const sy = cam.H * 0.42 + Math.sin(a) * cam.H * 0.28;
        g.beginPath(); g.arc(sx, sy, 12, 0, Math.PI * 2); g.fill();
      }
    } else {
      g.fillStyle = 'rgba(38, 36, 46, 0.55)';
      g.fillRect(0, 0, cam.W, cam.H);
      g.strokeStyle = '#fff0cc';
      g.lineWidth = Math.max(8, cam.H * 0.018);
      g.beginPath();
      g.moveTo(cam.W * 0.38, cam.H * 0.28); g.lineTo(cam.W * 0.62, cam.H * 0.58);
      g.moveTo(cam.W * 0.62, cam.H * 0.28); g.lineTo(cam.W * 0.38, cam.H * 0.58);
      g.stroke();
    }
  }

  // Layout interactive Hanzi card hotspots (tap + drag-to-stage!)
  function layout() {
    const S = K.S;
    if (!S) return;
    const byId = new Map(S.slots.map((o) => [o.id, o]));
    hotspots.innerHTML = '';
    hudActions.innerHTML = '';

    const cardW = Math.max(105, Math.min(220, 230 * cam.s));
    const cardH = Math.max(100, Math.min(165, 165 * cam.s));

    for (const a of K.api.legalActions()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-ga-action', a.id);
      const o = a.at && byId.get(a.at);
      if (o) {
        const c = toScreen(o.x, o.y);
        b.className = 'hotspot';
        Object.assign(b.style, {
          left: `${c.x - cardW / 2}px`,
          top: `${c.y - cardH / 2}px`,
          width: `${cardW}px`,
          height: `${cardH}px`,
        });
        const slotNum = S.slots.indexOf(o) + 1;
        b.setAttribute('aria-label', `${o.ch} ${o.py}`);

        const keyBadge = document.createElement('span');
        keyBadge.className = 'card-key';
        keyBadge.textContent = String(slotNum);
        b.appendChild(keyBadge);

        if (showPinyin || S.hintActive) {
          const pyEl = document.createElement('span');
          pyEl.className = 'card-py';
          pyEl.textContent = o.py;
          b.appendChild(pyEl);
        }
        const chEl = document.createElement('span');
        chEl.className = 'card-ch';
        chEl.textContent = o.ch;
        b.appendChild(chEl);

        enableDragToStage(b, a.id);
        hotspots.appendChild(b);
      } else if (a.id === 'hint') {
        b.textContent = t('action.hint', { count: S.turnsLeft });
        b.className = 'ga-button';
        hudActions.appendChild(b);
      }
    }

    // Owl speech bubble (keep cleanly inside viewport on all aspect ratios)
    const kPos = toScreen(S.keeper.x + 40, S.keeper.y - 88);
    const bubble = document.createElement('div');
    bubble.className = 'bubble ga-dialogue';
    bubble.textContent = t(S.keeper.line, {
      ch: S.targetItem?.ch || '',
      word: S.targetItem?.word || '',
    });
    bubble.style.top = `${Math.max(110, kPos.y)}px`;
    bubbles.replaceChildren(bubble);
    const halfW = bubble.getBoundingClientRect().width / 2;
    const minLeft = halfW + 14;
    const maxLeft = Math.max(minLeft, cam.W - halfW - 14);
    bubble.style.left = `${Math.max(minLeft, Math.min(kPos.x, maxLeft))}px`;

    // HUD status
    const status = K.api.status();
    const heartsLeft = Math.max(0, S.maxMistakes - S.mistakes);
    hudProgress.textContent = t('hud.progress', {
      score: S.score,
      target: S.target,
      hearts: '💛'.repeat(heartsLeft) || '🤍',
    });

    if (activeMode === 'review') {
      hudModeBadge.hidden = false;
      hudModeBadge.textContent = t('badge.reviewMode');
    } else {
      hudModeBadge.hidden = true;
    }

    // Sticker tray
    stickerTray.innerHTML = '';
    for (const st of S.stickers) {
      const chip = document.createElement('span');
      chip.className = 'sticker-chip';
      chip.textContent = `${st.emoji} ${st.ch}`;
      stickerTray.appendChild(chip);
    }

    if (status !== 'playing') {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'ga-button';
      retry.setAttribute('data-ga-restart', '');
      retry.setAttribute('data-ga-ui', 'restart');
      retry.textContent = status === 'won' ? t('action.nextRound') : t('action.retry');
      hudActions.replaceChildren(retry);
    }
  }

  // Smooth touch & mouse drag-to-stage (still supports instant tap/click!)
  function enableDragToStage(btn, actionId) {
    let startX = 0, startY = 0, dragging = false, pointerId = null;

    btn.addEventListener('pointerdown', (e) => {
      if (document.documentElement.dataset.gaState !== 'playing') return;
      startX = e.clientX;
      startY = e.clientY;
      dragging = false;
      pointerId = e.pointerId;
      btn.setAttribute('aria-pressed', 'true');
      try { btn.setPointerCapture(pointerId); } catch { /* ignore */ }
    });

    btn.addEventListener('pointermove', (e) => {
      if (pointerId !== e.pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) > 14) {
        dragging = true;
        btn.classList.add('dragging');
      }
      if (dragging) {
        btn.style.transform = `translate(${dx}px, ${dy}px) scale(1.1)`;
        const dz = dropzoneEl.getBoundingClientRect();
        const over = e.clientX >= dz.left && e.clientX <= dz.right && e.clientY >= dz.top && e.clientY <= dz.bottom;
        dropzoneEl.classList.toggle('drop-active', over);
      }
    });

    btn.addEventListener('pointerup', (e) => {
      if (pointerId !== e.pointerId) return;
      pointerId = null;
      btn.removeAttribute('aria-pressed');
      if (dragging) {
        const dz = dropzoneEl.getBoundingClientRect();
        const over = e.clientX >= dz.left && e.clientX <= dz.right && e.clientY >= dz.top && e.clientY <= dz.bottom;
        dropzoneEl.classList.remove('drop-active');
        btn.classList.remove('dragging');
        btn.style.transform = '';
        dragging = false;
        btn.dataset.justDragged = '1';
        if (over) K.api.step(actionId);
      }
    });
  }

  // Click handler for hotspots & bottom actions
  document.body.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-ga-action]');
    if (actionBtn) {
      if (actionBtn.dataset.justDragged === '1') {
        delete actionBtn.dataset.justDragged;
        return;
      }
      K.api.step(actionBtn.getAttribute('data-ga-action'));
      return;
    }
    if (e.target.closest('[data-ga-restart]')) {
      startConfiguredRound(true);
    }
  });

  // Keyboard shortcuts (1-4 pick card, H hint, Space/S replay voice)
  window.addEventListener('keydown', (e) => {
    if (document.documentElement.dataset.gaState !== 'playing' || !modal.hidden) return;
    if (e.key >= '1' && e.key <= '3') {
      K.api.step(`pick-slot-${Number(e.key) - 1}`);
    } else if (e.key.toLowerCase() === 'h') {
      K.api.step('hint');
    } else if (e.key.toLowerCase() === 's') {
      speakCurrentPrompt();
    }
  });

  // Top bar controls
  levelTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-level]');
    if (!btn) return;
    activeLevel = Number(btn.dataset.level);
    activeMode = 'adventure';
    for (const b of levelTabs.querySelectorAll('.pill-btn')) {
      b.classList.toggle('active', b === btn);
    }
    startConfiguredRound(true);
  });

  themeSelect.addEventListener('change', () => {
    activeTheme = themeSelect.value;
    activeMode = 'adventure';
    startConfiguredRound(true);
  });

  btnReview.addEventListener('click', () => {
    activeMode = 'review';
    startConfiguredRound(true);
  });

  btnPinyin.addEventListener('click', () => {
    showPinyin = !showPinyin;
    btnPinyin.textContent = showPinyin ? t('ui.pinyinOn') : t('ui.pinyinOff');
    layout();
  });

  btnSpeak.addEventListener('click', () => speakCurrentPrompt());

  // Voice selector dropdown (offline human pack + all available browser Chinese voices)
  function populateVoices() {
    if (!window.HanziVoice || !voiceSelect) return;
    const isZh = /^zh/i.test(document.documentElement.lang);
    const list = window.HanziVoice.listVoices(isZh);
    const currentId = window.HanziVoice.getVoiceId();
    voiceSelect.innerHTML = '';
    let matched = false;
    for (const v of list) {
      const opt = document.createElement('option');
      opt.value = v.id;
      opt.textContent = v.label;
      if (v.id === currentId) {
        opt.selected = true;
        matched = true;
      }
      voiceSelect.appendChild(opt);
    }
    if (!matched && list.length > 0) {
      window.HanziVoice.setVoiceId(list[0].id);
      voiceSelect.value = list[0].id;
    }
  }

  voiceSelect.addEventListener('change', () => {
    if (!window.HanziVoice) return;
    window.HanziVoice.setVoiceId(voiceSelect.value);
    speakCurrentPrompt();
  });

  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.addEventListener?.('voiceschanged', populateVoices);
  }

  // Speed button & draggable slider popover
  function syncSpeedUI() {
    if (!window.HanziVoice) return;
    const r = window.HanziVoice.getRate();
    const label = r.toFixed(2).replace(/0$/, '');
    btnSpeed.textContent = t('ui.speedBtn', { rate: label });
    speedValue.textContent = `${r.toFixed(2)}x`;
    speedSlider.value = String(r);
  }

  btnSpeed.addEventListener('click', (e) => {
    e.stopPropagation();
    speedPopover.hidden = !speedPopover.hidden;
  });

  speedPopover.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => {
    if (!speedPopover.hidden) speedPopover.hidden = true;
  });

  speedSlider.addEventListener('input', () => {
    if (!window.HanziVoice) return;
    window.HanziVoice.setRate(Number(speedSlider.value));
    syncSpeedUI();
  });

  speedSlider.addEventListener('change', () => {
    speakCurrentPrompt();
  });

  btnMute.addEventListener('click', () => {
    muted = !muted;
    btnMute.textContent = muted ? '🔇' : '🔊';
    if (muted && window.HanziVoice) window.HanziVoice.stop();
  });

  // Ebbinghaus Dashboard & 1,000-Char Atlas Modal
  function renderDashboard() {
    if (!EB || !BANK.length) return;
    const stats = EB.getStats(BANK);
    const isZh = /^zh/i.test(document.documentElement.lang);
    const labels = isZh ? EB.STAGE_LABELS_ZH : EB.STAGE_LABELS_EN;

    ebSummary.innerHTML = `
      <div class="stat-box">
        <div class="stat-label">${t('modal.totalLearned')}</div>
        <div class="stat-value">${stats.totalLearned} / ${stats.totalChars}</div>
        <div class="stat-bar"><div style="width:${(stats.totalLearned / stats.totalChars) * 100}%"></div></div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('modal.dueNow')}</div>
        <div class="stat-value">${stats.totalDue}</div>
        <div class="stat-label">${t('modal.avgRetention')}: ${stats.avgRetention}%</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('level.1')}</div>
        <div class="stat-value">${stats.byLevel[1].learned} / ${stats.byLevel[1].total}</div>
        <div class="stat-bar"><div style="width:${(stats.byLevel[1].learned / stats.byLevel[1].total) * 100}%"></div></div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('level.2')} · ${t('level.3')}</div>
        <div class="stat-value">${stats.byLevel[2].learned + stats.byLevel[3].learned} / ${stats.byLevel[2].total + stats.byLevel[3].total}</div>
        <div class="stat-bar"><div style="width:${((stats.byLevel[2].learned + stats.byLevel[3].learned) / (stats.byLevel[2].total + stats.byLevel[3].total)) * 100}%"></div></div>
      </div>
    `;

    const maxStageCount = Math.max(1, ...stats.stageCounts);
    ebCurveBars.innerHTML = stats.stageCounts.map((count, idx) => {
      const pct = Math.round((count / maxStageCount) * 100);
      return `
        <div class="curve-col">
          <div class="curve-count">${count}</div>
          <div class="curve-bar-wrap"><div class="curve-bar-fill" style="height:${count ? Math.max(10, pct) : 0}%"></div></div>
          <div class="curve-label">${labels[idx]}</div>
        </div>
      `;
    }).join('');

    renderAtlas();
    updateDueBadge();
  }

  function renderAtlas() {
    const records = EB.loadRecords();
    const now = EB.virtualNow();
    const lvl = Number(atlasLevelFilter.value) || 0;
    const q = (atlasSearch.value || '').trim().toLowerCase();

    const filtered = BANK.filter((item) => {
      if (lvl && item.level !== lvl) return false;
      if (!q) return true;
      return item.ch.includes(q) || item.word.includes(q) || item.py.toLowerCase().includes(q);
    });

    atlasGrid.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const item of filtered) {
      const rec = records[item.ch];
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'atlas-cell';
      if (rec && rec.seen > 0) {
        cell.classList.add(rec.nextReview <= now ? 'due' : 'learned');
      }
      const stageText = rec && rec.seen > 0 ? `S${rec.stage + 1} · ${Math.round(EB.retentionOf(rec, now) * 100)}%` : `L${item.level}`;
      cell.innerHTML = `
        <span class="atlas-py">${item.py}</span>
        <span class="atlas-ch">${item.ch}</span>
        <span class="atlas-meta">${item.word}</span>
        <span class="atlas-meta">${stageText}</span>
      `;
      cell.addEventListener('click', () => {
        playTone([523, 659], 0.1);
        if (window.HanziVoice) {
          window.HanziVoice.speakItem(item, { muted, fast: FAST, includeWord: true });
        }
      });
      frag.appendChild(cell);
    }
    atlasGrid.appendChild(frag);
  }

  btnDashboard.addEventListener('click', () => {
    renderDashboard();
    modal.hidden = false;
  });
  modalClose.addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
  atlasLevelFilter.addEventListener('change', renderAtlas);
  atlasSearch.addEventListener('input', renderAtlas);

  btnStartReviewModal.addEventListener('click', () => {
    modal.hidden = true;
    activeMode = 'review';
    startConfiguredRound(true);
  });

  btnSimDay.addEventListener('click', () => {
    EB.advanceSimulatedDays(1);
    renderDashboard();
  });

  btnResetEb.addEventListener('click', () => {
    EB.resetAllProgress();
    renderDashboard();
  });

  // React to kernel events (update Ebbinghaus curve, SFX, TTS, magic burst!)
  K.on((ev) => {
    layout();
    if (ev !== 'step') return;
    for (const e of K.S.events || []) {
      if (e.kind === 'magic') {
        if (EB && !FAST) EB.recordResult(e.ch, true);
        updateDueBadge();
        spawnMagicBurst(STAGE_CENTER.x, STAGE_CENTER.y, '#10b981');
        playTone([523.25, 659.25, 783.99], 0.16);
        if (!FAST) {
          ceremony.textContent = `${e.emoji} ${e.ch} · ${e.word}！`;
          ceremony.classList.remove('go');
          void ceremony.offsetWidth;
          ceremony.classList.add('go');
          if (K.api.status() === 'won') {
            playTone([523.25, 659.25, 783.99, 1046.5], 0.22);
          } else if (window.HanziVoice) {
            setTimeout(() => {
              if (K.api.status() === 'playing') {
                window.HanziVoice.speakItem(K.S.targetItem, { muted, fast: FAST, includeWord: true });
                const nextItem = K.S.deck && K.S.deck[K.S.deckIndex + 1];
                if (nextItem) window.HanziVoice.prefetchItem(nextItem);
              }
            }, 420);
          }
        }
      } else if (e.kind === 'gentle-miss') {
        if (EB && !FAST) EB.recordResult(e.targetCh, false);
        updateDueBadge();
        playTone([330, 293], 0.15);
        if (!FAST && window.HanziVoice) {
          const pickedSlot = K.S.slots.find((s) => s.id === e.at);
          window.HanziVoice.speakCompare(pickedSlot?.py, e.pickedCh, K.S.targetItem, { muted, fast: FAST });
        }
      } else if (e.kind === 'hint') {
        playTone([440, 554], 0.12);
        speakCurrentPrompt();
      }
    }
  });

  // Speak first prompt when player clicks Start on Ready screen
  window.addEventListener('ga:run-state', () => {
    if (document.documentElement.dataset.gaState === 'playing') {
      speakCurrentPrompt();
    }
  });

  function frame(now) {
    drawWorld(now);
    requestAnimationFrame(frame);
  }

  addEventListener('resize', () => { resize(); layout(); });
  populateThemes();
  populateVoices();
  syncSpeedUI();
  resize();
  startConfiguredRound(false);
  window.__GA__ = K.api;
  layout();
  requestAnimationFrame(frame);
})();
