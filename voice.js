// Whole-word Chinese Neural Voice Engine (powered by rany2/edge-tts + disk cache)
// with iPad Safari audio-unlock support, 100% static HTTPS GitHub Pages compatibility,
// and offline single-char human MP3 + browser TTS fallbacks.
(() => {
  const NEURAL_STATIC_BASE = 'assets/voice-neural/';
  const NEURAL_SERVER_URL = 'http://127.0.0.1:23860/tts';
  const PINYIN_BASE_URL = 'assets/voice-pinyin/';
  const RATE_KEY = 'hanzi-town:voice-rate:v2';
  const VOICE_KEY = 'hanzi-town:voice-id:v2';
  const HUMAN_PACK_ID = 'pack:human-mp3';
  const DEFAULT_VOICE_ID = 'neural:zh-CN-XiaoxiaoNeural';

  const IS_LOCAL_DEV = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname);
  const STATIC_NEURAL_VOICES = new Set(['zh-CN-XiaoxiaoNeural']);

  const NEURAL_VOICES = [
    { id: 'neural:zh-CN-XiaoxiaoNeural', voice: 'zh-CN-XiaoxiaoNeural', zh: '晓晓 · 温柔女声 (推荐)', en: 'Xiaoxiao · Warm (Recommended)' },
    { id: 'neural:zh-CN-XiaoyiNeural', voice: 'zh-CN-XiaoyiNeural', zh: '晓伊 · 活泼女声', en: 'Xiaoyi · Bright' },
    { id: 'neural:zh-CN-YunxiaNeural', voice: 'zh-CN-YunxiaNeural', zh: '云夏 · 可爱童声', en: 'Yunxia · Child' },
    { id: 'neural:zh-CN-YunxiNeural', voice: 'zh-CN-YunxiNeural', zh: '云希 · 阳光男声', en: 'Yunxi · Cheerful' },
    { id: 'neural:zh-CN-YunjianNeural', voice: 'zh-CN-YunjianNeural', zh: '云健 · 爸爸故事', en: 'Yunjian · Storyteller' },
    { id: 'neural:zh-CN-YunyangNeural', voice: 'zh-CN-YunyangNeural', zh: '云扬 · 标准播音', en: 'Yunyang · Clear' },
    { id: 'neural:zh-CN-liaoning-XiaobeiNeural', voice: 'zh-CN-liaoning-XiaobeiNeural', zh: '晓北 · 亲切东北', en: 'Xiaobei · Gentle' },
    { id: 'neural:zh-CN-shaanxi-XiaoniNeural', voice: 'zh-CN-shaanxi-XiaoniNeural', zh: '晓妮 · 亲切陕西', en: 'Xiaoni · Friendly' },
  ];

  const TONE_MAP = {
    'ā': ['a', 1], 'á': ['a', 2], 'ǎ': ['a', 3], 'à': ['a', 4],
    'ē': ['e', 1], 'é': ['e', 2], 'ě': ['e', 3], 'è': ['e', 4],
    'ī': ['i', 1], 'í': ['i', 2], 'ǐ': ['i', 3], 'ì': ['i', 4],
    'ō': ['o', 1], 'ó': ['o', 2], 'ǒ': ['o', 3], 'ò': ['o', 4],
    'ū': ['u', 1], 'ú': ['u', 2], 'ǔ': ['u', 3], 'ù': ['u', 4],
    'ǖ': ['uu', 1], 'ǘ': ['uu', 2], 'ǚ': ['uu', 3], 'ǜ': ['uu', 4],
    'ü': ['uu', 0],
  };

  // Lookup table for character -> item id (used for static GitHub Pages compare playback)
  const charToItem = new Map();
  if (Array.isArray(window.HANZI_BANK)) {
    for (const entry of window.HANZI_BANK) {
      if (!charToItem.has(entry.ch)) charToItem.set(entry.ch, entry);
    }
  }

  let rate = 1.0;
  let selectedVoiceId = DEFAULT_VOICE_ID;
  try {
    const savedRate = Number(localStorage.getItem(RATE_KEY));
    if (Number.isFinite(savedRate) && savedRate >= 0.75 && savedRate <= 1.8) rate = savedRate;
    const savedVoice = localStorage.getItem(VOICE_KEY);
    if (savedVoice) selectedVoiceId = savedVoice;
  } catch { /* ignore */ }

  // On GitHub Pages / non-local HTTPS hosts, fall back to static-bundled XiaoxiaoNeural if an unbundled voice was saved
  if (!IS_LOCAL_DEV && selectedVoiceId.startsWith('neural:') && !STATIC_NEURAL_VOICES.has(selectedVoiceId.slice(7))) {
    selectedVoiceId = DEFAULT_VOICE_ID;
  }

  // Persistent shared HTMLAudioElement for reliable iPad/iOS Safari playback across async callbacks
  const sharedAudio = new Audio();
  sharedAudio.preload = 'auto';
  sharedAudio.setAttribute('playsinline', '');
  let audioUnlocked = false;
  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      sharedAudio.src = SILENT_WAV;
      const p = sharedAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { sharedAudio.pause(); }).catch(() => {});
      }
    } catch { /* ignore */ }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
    window.addEventListener('touchend', unlockAudio, { once: true, passive: true });
  }

  function applyAudioRate(audio, targetRate) {
    audio.preservesPitch = true;
    audio.mozPreservesPitch = true;
    audio.webkitPreservesPitch = true;
    audio.playbackRate = targetRate;
  }

  function getRate() { return rate; }
  function setRate(v) {
    const clamped = Math.max(0.75, Math.min(1.8, Math.round(Number(v) * 20) / 20));
    rate = Number.isFinite(clamped) ? clamped : 1.0;
    try { localStorage.setItem(RATE_KEY, String(rate)); } catch { /* ignore */ }
    applyAudioRate(sharedAudio, rate);
    return rate;
  }

  function getVoiceId() { return selectedVoiceId; }
  function setVoiceId(id) {
    let next = id || DEFAULT_VOICE_ID;
    if (!IS_LOCAL_DEV && next.startsWith('neural:') && !STATIC_NEURAL_VOICES.has(next.slice(7))) {
      next = DEFAULT_VOICE_ID;
    }
    selectedVoiceId = next;
    try { localStorage.setItem(VOICE_KEY, selectedVoiceId); } catch { /* ignore */ }
    return selectedVoiceId;
  }

  function listVoices(isZh = true) {
    const neuralList = IS_LOCAL_DEV
      ? NEURAL_VOICES
      : NEURAL_VOICES.filter((v) => STATIC_NEURAL_VOICES.has(v.voice));

    const options = neuralList.map((v) => ({
      id: v.id,
      label: isZh ? v.zh : v.en,
    }));
    options.push({
      id: HUMAN_PACK_ID,
      label: isZh ? '离线拼音录音包 (单字)' : 'Offline Pinyin Pack (Char)',
    });
    if (typeof speechSynthesis !== 'undefined') {
      const voices = speechSynthesis.getVoices() || [];
      const zhVoices = voices.filter((v) => /zh|cmn|chinese|mandarin/i.test(`${v.lang} ${v.name}`));
      for (const v of zhVoices) {
        const shortName = v.name
          .replace(/^Microsoft\s+/i, '')
          .replace(/\s*-\s*Chinese.*$/i, '')
          .replace(/\s*\(Simplified.*?\)/i, '')
          .trim();
        options.push({
          id: `tts:${v.voiceURI}`,
          label: `${shortName || v.name} (${v.lang})`,
          voice: v,
        });
      }
    }
    return options;
  }

  function findBrowserVoice(id) {
    if (!id || !id.startsWith('tts:') || typeof speechSynthesis === 'undefined') return null;
    const uri = id.slice(4);
    const voices = speechSynthesis.getVoices() || [];
    return voices.find((v) => v.voiceURI === uri) || null;
  }

  function pinyinToFileKey(py) {
    if (!py) return null;
    let tone = 5;
    let out = '';
    for (const ch of py.trim().toLowerCase()) {
      const m = TONE_MAP[ch];
      if (m) {
        out += m[0];
        if (m[1]) tone = m[1];
      } else {
        out += ch;
      }
    }
    return `${out}${tone}`;
  }

  let currentToken = 0;
  const prefetchedKeys = new Set();

  function stop() {
    currentToken += 1;
    try {
      sharedAudio.onended = null;
      sharedAudio.onerror = null;
      sharedAudio.pause();
    } catch { /* ignore */ }
    if (typeof speechSynthesis !== 'undefined') {
      try { speechSynthesis.cancel(); } catch { /* ignore */ }
    }
  }

  function playUrl(url, playbackRate, token) {
    return new Promise((resolve) => {
      if (!url || token !== currentToken) return resolve(false);
      sharedAudio.onended = null;
      sharedAudio.onerror = null;
      sharedAudio.src = url;
      applyAudioRate(sharedAudio, playbackRate);

      const done = (ok) => {
        sharedAudio.onended = null;
        sharedAudio.onerror = null;
        resolve(ok);
      };
      sharedAudio.onended = () => done(true);
      sharedAudio.onerror = () => done(false);

      const p = sharedAudio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => done(false));
      }
    });
  }

  function speakBrowserTTS(text, voiceObj = null) {
    if (typeof speechSynthesis === 'undefined') return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voiceObj?.lang || 'zh-CN';
      if (voiceObj) u.voice = voiceObj;
      u.rate = Math.max(0.75, Math.min(1.8, rate));
      speechSynthesis.speak(u);
    } catch { /* ignore */ }
  }

  async function playOfflinePinyin(py, token) {
    const key = pinyinToFileKey(py);
    if (!key) return false;
    let ok = await playUrl(`${PINYIN_BASE_URL}${key}.mp3`, rate, token);
    if (!ok && key.endsWith('5') && token === currentToken) {
      ok = await playUrl(`${PINYIN_BASE_URL}${key.slice(0, -1)}1.mp3`, rate, token);
    }
    return ok;
  }

  async function playNeuralPhrase(voiceName, text, cacheKey, token) {
    if (cacheKey) {
      const staticUrl = `${NEURAL_STATIC_BASE}${voiceName}/${cacheKey}.mp3`;
      const okStatic = await playUrl(staticUrl, rate, token);
      if (okStatic) return true;
      if (token !== currentToken) return false;
    }
    if (!IS_LOCAL_DEV) return false;
    const qs = new URLSearchParams({ voice: voiceName, text });
    if (cacheKey) qs.set('key', cacheKey);
    const serverUrl = `${NEURAL_SERVER_URL}?${qs.toString()}`;
    return playUrl(serverUrl, rate, token);
  }

  // Silently pre-warm next item's MP3 on disk & browser HTTP cache
  function prefetchItem(item) {
    if (!item || !selectedVoiceId.startsWith('neural:')) return;
    const voiceName = selectedVoiceId.slice(7);
    const cacheKey = `item-${item.id}`;
    const tag = `${voiceName}:${cacheKey}`;
    if (prefetchedKeys.has(tag)) return;
    prefetchedKeys.add(tag);

    const staticUrl = `${NEURAL_STATIC_BASE}${voiceName}/${cacheKey}.mp3`;
    if (!IS_LOCAL_DEV) {
      fetch(staticUrl).catch(() => {});
      return;
    }
    fetch(staticUrl, { method: 'HEAD' })
      .then((res) => {
        if (res.ok) return;
        const qs = new URLSearchParams({
          voice: voiceName,
          text: `${item.ch}，${item.word}`,
          key: cacheKey,
        });
        return fetch(`${NEURAL_SERVER_URL}?${qs.toString()}`);
      })
      .catch(() => {});
  }

  async function speakItem(item, { muted = false, fast = false, includeWord = true } = {}) {
    if (muted || fast || !item) return;
    stop();
    const token = currentToken;
    const phrase = includeWord && item.word ? `${item.ch}，${item.word}` : item.ch;

    if (selectedVoiceId.startsWith('neural:')) {
      const voiceName = selectedVoiceId.slice(7);
      const cacheKey = includeWord && item.word ? `item-${item.id}` : null;
      const ok = await playNeuralPhrase(voiceName, phrase, cacheKey, token);
      if (ok || token !== currentToken) return;
      const okPin = await playOfflinePinyin(item.py, token);
      if (!okPin && token === currentToken) speakBrowserTTS(phrase);
      return;
    }

    if (selectedVoiceId === HUMAN_PACK_ID) {
      const ok = await playOfflinePinyin(item.py, token);
      if (!ok && token === currentToken) speakBrowserTTS(phrase);
      return;
    }

    const voiceObj = findBrowserVoice(selectedVoiceId);
    speakBrowserTTS(phrase, voiceObj);
  }

  async function speakCompare(pickedPy, pickedCh, targetItem, { muted = false, fast = false } = {}) {
    if (muted || fast || !targetItem) return;
    stop();
    const token = currentToken;
    const compareText = pickedCh
      ? `${pickedCh}。${targetItem.ch}，${targetItem.word}`
      : `${targetItem.ch}，${targetItem.word}`;

    if (selectedVoiceId.startsWith('neural:')) {
      const voiceName = selectedVoiceId.slice(7);
      if (IS_LOCAL_DEV) {
        const ok = await playNeuralPhrase(voiceName, compareText, null, token);
        if (ok || token !== currentToken) return;
      } else {
        // On static GitHub Pages, play picked char's static neural MP3 then target's static neural MP3
        const pickedItem = pickedCh ? charToItem.get(pickedCh) : null;
        let ok = true;
        if (pickedItem) {
          ok = await playNeuralPhrase(voiceName, `${pickedItem.ch}，${pickedItem.word}`, `item-${pickedItem.id}`, token);
        } else if (pickedPy) {
          ok = await playOfflinePinyin(pickedPy, token);
        }
        if (token !== currentToken) return;
        const okTarget = await playNeuralPhrase(voiceName, `${targetItem.ch}，${targetItem.word}`, `item-${targetItem.id}`, token);
        if (ok && okTarget) return;
      }
      if (token !== currentToken) return;
      if (pickedPy) await playOfflinePinyin(pickedPy, token);
      if (token === currentToken) await playOfflinePinyin(targetItem.py, token);
      return;
    }

    if (selectedVoiceId === HUMAN_PACK_ID) {
      if (pickedPy) await playOfflinePinyin(pickedPy, token);
      if (token === currentToken) await playOfflinePinyin(targetItem.py, token);
      return;
    }

    const voiceObj = findBrowserVoice(selectedVoiceId);
    speakBrowserTTS(compareText, voiceObj);
  }

  window.HanziVoice = {
    HUMAN_PACK_ID,
    DEFAULT_VOICE_ID,
    NEURAL_VOICES,
    speakItem,
    speakCompare,
    prefetchItem,
    stop,
    getRate,
    setRate,
    getVoiceId,
    setVoiceId,
    listVoices,
    pinyinToFileKey,
  };
})();
