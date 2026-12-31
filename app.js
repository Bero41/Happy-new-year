/* =====================================================================
   CONFIG — Central Settings (Easy to Tweak!)
   ===================================================================== */
const CONFIG = {
  // Exact Vietnamese wish message (displayed verbatim with typewriter effect)
  wishMessage:
    'Chúc cho gia đình mình năm mới nhiều sức khoẻ, nhiều tiền, nhiều người yêu mến! Chúc cho gia đình mình luôn hoà thuận và nhường nhịn nhau:3333',

  // Typewriter speed in milliseconds per character
  typewriterSpeedMs: 30,

  // Character labels & badge accent colors
  familyMembers: [
    { id: 'dad', name: 'Ba', role: 'Áo dài xanh', color: '#3B82F6' },
    { id: 'mom', name: 'Mẹ', role: 'Áo dài đỏ', color: '#E11D48' },
    { id: 'sister', name: 'Chị hai', role: 'Áo dài vàng', color: '#FACC15' },
    { id: 'me', name: 'Bảo', role: 'Áo dài trắng kem', color: '#FFF3D1' },
  ],

  // Color palette
  palette: {
    goldBright: '#FFF2B2',
    goldMain: '#FFD700',
    goldWarm: '#F4C430',
    luckyRed: '#D92332',
    // Multicolor fireworks palette
    fireworks: [
      '#FFD700', // Metallic Gold
      '#FF3B5C', // Ruby Red
      '#FF6B8B', // Pastel Pink
      '#38F9D7', // Electric Cyan
      '#C084FC', // Royal Lavender
      '#4ADE80', // Emerald Mint
      '#FF9F68', // Peach / Coral
      '#FFFDF0', // Warm White
    ],
  },

  // Particle & FX counts
  fx: {
    pixelSize: 3, // Base crisp pixel block size for FX overlay
    maxFireworkParticles: 650,
    ambientFireworkIntervalMs: 950,
    fallingMoneyCount: 24, // Continuous fluttering cash bills
    ambientCoinCount: 26, // Continuous shimmering falling gold coins
    celebrationBurstVolley: 6, // Extra rockets launched on button click
    celebrationBurstCoins: 38, // Extra gold coins bursting on button click
    celebrationBurstMoney: 16, // Extra cash bills on button click
    starCount: 72,
    sparkleDustCount: 26,
  },

  // Audio settings
  audio: {
    masterVolume: 0.36,
    bgmVolume: 0.11,
    typeBlipVolume: 0.032,
  },
};

/* =====================================================================
   PROCEDURAL 8-BIT AUDIO ENGINE (Web Audio API)
   Zero external audio files — warm, cheerful, non-harsh retro sound.
   ===================================================================== */
const SoundEngine = (() => {
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let enabled = false;
  let unlocked = false;
  let bgmTimer = null;
  let bgmStep = 0;

  // Cheerful cozy festive pentatonic music-box loop (MIDI-like note frequencies)
  const BGM_MELODY = [
    523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33,
    523.25, 659.25, 783.99, 880.0, 1046.5, 0, 880.0, 0,
    783.99, 659.25, 587.33, 0, 523.25, 587.33, 659.25, 0,
    783.99, 0, 587.33, 523.25, 523.25, 0, 0, 0,
  ];
  const BGM_BASS = [
    261.63, 0, 0, 0, 196.0, 0, 0, 0,
    220.0, 0, 0, 0, 261.63, 0, 0, 0,
    196.0, 0, 0, 0, 220.0, 0, 0, 0,
    196.0, 0, 261.63, 0, 261.63, 0, 0, 0,
  ];

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? CONFIG.audio.masterVolume : 0;
    masterGain.connect(ctx.destination);

    // Pre-generate 1.2s white noise buffer for firework whoosh & pops
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 1.2);
    noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return true;
  }

  function unlockAndEnable(playGreeting = true) {
    if (!ensureContext()) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const wasUnlocked = unlocked;
    unlocked = true;
    enabled = true;
    masterGain.gain.setTargetAtTime(CONFIG.audio.masterVolume, ctx.currentTime, 0.03);
    startBGM();
    if (!wasUnlocked && playGreeting) {
      playFanfare();
    }
    return true;
  }

  function toggle() {
    if (!unlocked) {
      unlockAndEnable(true);
      return enabled;
    }
    enabled = !enabled;
    if (enabled) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      masterGain.gain.setTargetAtTime(CONFIG.audio.masterVolume, ctx.currentTime, 0.03);
      startBGM();
      playCoinBurst(false);
    } else {
      masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      stopBGM();
    }
    return enabled;
  }

  function playNote(freq, startTime, duration, type, peakGain) {
    if (!ctx || !enabled || freq <= 0) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  // Soft rising "whoosh" on firework launch
  function playLaunch() {
    if (!ctx || !enabled || !noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.34);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
    src.stop(now + 0.38);
  }

  // Warm low-pass filtered pixel burst & soft crackle
  function playFireworkPop(big = false) {
    if (!ctx || !enabled || !noiseBuffer) return;
    const now = ctx.currentTime;

    // Warm thump / boom
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 1150 : 880, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + (big ? 0.55 : 0.38));

    const gain = ctx.createGain();
    const peak = big ? 0.34 : 0.22;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (big ? 0.58 : 0.42));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
    src.stop(now + 0.62);

    // Subtle pixel crackle sparkles
    const pops = big ? 3 : 2;
    for (let i = 0; i < pops; i++) {
      const t = now + 0.06 + Math.random() * 0.16;
      const crackleFreq = 1200 + Math.random() * 1400;
      playNote(crackleFreq, t, 0.045, 'square', 0.024);
    }
  }

  // Classic joyful retro coin pickup arpeggio (B5 -> E6 -> G#6)
  function playCoinBurst(rich = true) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    playNote(987.77, now, 0.1, 'square', 0.085); // B5
    playNote(1318.51, now + 0.065, 0.22, 'square', 0.08); // E6
    if (rich) {
      playNote(1661.22, now + 0.13, 0.24, 'triangle', 0.1); // G#6 shimmer
    }
  }

  // Bright welcoming RPG celebration fanfare
  function playFanfare() {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const notes = [
      { f: 523.25, t: 0.0, d: 0.13 }, // C5
      { f: 659.25, t: 0.11, d: 0.13 }, // E5
      { f: 783.99, t: 0.22, d: 0.13 }, // G5
      { f: 1046.5, t: 0.34, d: 0.38 }, // C6
      { f: 1318.51, t: 0.44, d: 0.36 }, // E6
    ];
    notes.forEach((n) => {
      playNote(n.f, now + n.t, n.d, 'triangle', 0.14);
      playNote(n.f * 0.5, now + n.t, n.d * 0.9, 'sine', 0.06);
    });
  }

  // Very soft typewriter tick
  function playTypeBlip(charIndex) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const pitch = 740 + (charIndex % 4) * 35;
    playNote(pitch, now, 0.028, 'triangle', CONFIG.audio.typeBlipVolume);
  }

  function startBGM() {
    if (bgmTimer || !enabled) return;
    const stepMs = 240;
    bgmTimer = window.setInterval(() => {
      if (!ctx || !enabled || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const m = BGM_MELODY[bgmStep % BGM_MELODY.length];
      const b = BGM_BASS[bgmStep % BGM_BASS.length];
      if (m > 0) playNote(m, now, 0.26, 'triangle', CONFIG.audio.bgmVolume);
      if (b > 0) playNote(b, now, 0.38, 'sine', CONFIG.audio.bgmVolume * 0.65);
      bgmStep++;
    }, stepMs);
  }

  function stopBGM() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  return {
    unlockAndEnable,
    toggle,
    isEnabled: () => enabled,
    isUnlocked: () => unlocked,
    playLaunch,
    playFireworkPop,
    playCoinBurst,
    playFanfare,
    playTypeBlip,
  };
})();

/* =====================================================================
   FAMILY PIXEL PORTRAIT RENDERER (Crisp 224x104 canvas, 60fps idle anim)
   4 Family Members wearing traditional Áo Dài with decorative motifs
   ===================================================================== */
const FamilyPortrait = (() => {
  const canvas = document.getElementById('family-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Helper: fill crisp integer rectangle
  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Draw a traditional swinging pixel lantern
  function drawLantern(cx, topY, swing) {
    const lx = Math.round(cx + swing);
    // Cord
    px(cx, 0, 1, topY, '#D4AF37');
    px(lx, topY, 1, 5, '#FFD700');
    // Top gold cap
    px(lx - 3, topY + 5, 7, 2, '#FFD700');
    px(lx - 2, topY + 4, 5, 1, '#FFF2B2');
    // Red lantern body
    px(lx - 5, topY + 7, 11, 2, '#B91C2C');
    px(lx - 6, topY + 9, 13, 8, '#D92332');
    px(lx - 5, topY + 17, 11, 2, '#B91C2C');
    // Inner warm glow highlight
    px(lx - 3, topY + 9, 2, 7, '#FF5C6C');
    px(lx - 1, topY + 10, 3, 5, '#FF9E6D');
    // Gold vertical ribs
    px(lx - 4, topY + 8, 1, 10, '#F4C430');
    px(lx + 4, topY + 8, 1, 10, '#F4C430');
    px(lx, topY + 11, 1, 3, '#FFF2B2');
    // Bottom cap & tassel
    px(lx - 3, topY + 19, 7, 2, '#FFD700');
    px(lx - 1, topY + 21, 3, 1, '#D92332');
    px(lx, topY + 22, 1, 5, '#FFD700');
    px(lx - 1, topY + 25, 1, 2, '#FF3B5C');
    px(lx + 1, topY + 25, 1, 2, '#FF3B5C');
  }

  // Draw small pixel hoa mai (apricot blossom) cluster
  function drawBlossom(x, y, size = 1) {
    px(x, y - size, size, size, '#FFD700');
    px(x - size, y, size, size, '#FFF2B2');
    px(x + size, y, size, size, '#FFD700');
    px(x, y + size, size, size, '#F4C430');
    px(x, y, size, size, '#FF7F50');
  }

  // Draw decorative backdrop inside the portrait frame
  function drawBackdrop(t) {
    const W = canvas.width;
    const H = canvas.height;

    // Deep velvet sky gradient in crisp horizontal pixel bands
    const bands = [
      '#24060D', '#2A0810', '#330A14', '#3C0C17',
      '#470E1B', '#521120', '#5B1424', '#4B101E',
    ];
    const bandH = 11;
    bands.forEach((c, i) => px(0, i * bandH, W, bandH, c));

    // Warm golden halo arch behind the family
    px(26, 16, 172, 72, 'rgba(255, 200, 70, 0.06)');
    px(42, 12, 140, 76, 'rgba(255, 210, 90, 0.06)');

    // Twinkling pixel stars in background
    const stars = [
      [28, 12], [58, 8], [82, 15], [112, 7], [142, 13], [166, 9], [194, 14],
      [48, 26], [108, 22], [160, 24], [198, 28],
    ];
    stars.forEach(([sx, sy], i) => {
      const pulse = Math.sin(t * 0.004 + i * 1.7);
      if (pulse > 0.25) {
        px(sx, sy, 1, 1, '#FFF2B2');
        if (pulse > 0.72) {
          px(sx - 1, sy, 3, 1, 'rgba(255, 242, 178, 0.55)');
          px(sx, sy - 1, 1, 3, 'rgba(255, 242, 178, 0.55)');
        }
      }
    });

    // Festive gold/champagne sparkle accents in upper corners
    const cornerSparkles = [
      [14, 10], [22, 6], [28, 12],
      [W - 15, 10], [W - 23, 6], [W - 29, 12],
    ];
    cornerSparkles.forEach(([sx, sy], i) => {
      const glow = Math.sin(t * 0.005 + i * 1.1);
      if (glow > 0.1) {
        px(sx, sy, 1, 1, '#FFFDF0');
        px(sx - 1, sy, 3, 1, 'rgba(255, 215, 0, 0.7)');
        px(sx, sy - 1, 1, 3, 'rgba(255, 215, 0, 0.7)');
      }
    });

    // Festive golden-crimson stage floor
    px(0, 88, W, 2, '#FFD700');
    px(0, 90, W, 1, '#B8860B');
    px(0, 91, W, 13, '#68111D');
    px(0, 94, W, 10, '#4F0B15');
    // Subtle woven gold floor pattern
    for (let x = 4; x < W; x += 12) {
      px(x, 92, 4, 1, '#D9A726');
      px(x + 6, 97, 2, 1, '#9E6E14');
    }

    // Swinging lanterns on left & right edges
    const swing = Math.sin(t * 0.0022) * 1.6;
    drawLantern(12, 8, swing);
    drawLantern(W - 13, 8, -swing);
  }

  // Draw tiny floral/diamond/cloud motif helper
  function drawMotifFlower(x, y, petalColor, centerColor) {
    px(x, y - 1, 1, 1, petalColor);
    px(x - 1, y, 1, 1, petalColor);
    px(x + 1, y, 1, 1, petalColor);
    px(x, y + 1, 1, 1, petalColor);
    px(x, y, 1, 1, centerColor);
  }

  function drawMotifDiamond(x, y, outer, inner) {
    px(x, y - 1, 1, 1, outer);
    px(x - 1, y, 1, 1, outer);
    px(x + 1, y, 1, 1, outer);
    px(x, y + 1, 1, 1, outer);
    px(x, y, 1, 1, inner);
  }

  // Draw one family member in crisp 16-bit pixel art
  function drawMember(spec, t, blink, hopOffset = 0, waveActive = false) {
    const bob = Math.sin(t * 0.0032 + spec.phase) > 0.35 ? -1 : 0;
    const cx = spec.x;
    const baseY = 90;
    const bodyY = baseY + Math.round(hopOffset);
    const h = spec.headTop + bob + Math.round(hopOffset);

    // Ground contact shadow (shrinks slightly during a happy hop)
    const shadowW = hopOffset < -2 ? 14 : 20;
    px(cx - Math.round(shadowW / 2), baseY - 1, shadowW, 3, 'rgba(18, 2, 6, 0.55)');
    px(cx - Math.round(shadowW * 0.4), baseY, Math.round(shadowW * 0.8), 2, 'rgba(18, 2, 6, 0.45)');

    // --- BACK HAIR (for long black hair: Mom & Older Sister) ---
    if (spec.longHair) {
      // Flowing silky black hair past shoulders
      px(cx - 9, h + 6, 18, 24, '#141118');
      px(cx - 10, h + 11, 20, 17, '#1B1722');
      px(cx - 9, h + 28, 18, 4, '#141118');
      px(cx - 8, h + 32, 3, 2, '#141118');
      px(cx + 5, h + 32, 3, 2, '#141118');
      // Subtle hair sheen highlight
      px(cx - 8, h + 13, 1, 10, '#322C3D');
      px(cx + 7, h + 15, 1, 8, '#322C3D');
    }

    // --- TROUSERS (Quần lụa) ---
    const pantsTop = bodyY - 22;
    px(cx - 6, pantsTop, 5, 19, spec.pantsMain);
    px(cx + 1, pantsTop, 5, 19, spec.pantsMain);
    px(cx - 6, pantsTop, 1, 19, spec.pantsShade);
    px(cx + 5, pantsTop, 1, 19, spec.pantsShade);
    // Shoes
    px(cx - 7, bodyY - 3, 6, 3, spec.shoeColor);
    px(cx + 1, bodyY - 3, 6, 3, spec.shoeColor);
    px(cx - 6, bodyY - 3, 4, 1, spec.shoeHighlight);
    px(cx + 2, bodyY - 3, 4, 1, spec.shoeHighlight);

    // --- ÁO DÀI BODY (Long traditional tunic with front & back flaps) ---
    const torsoTop = h + 20;
    const flapBottom = bodyY - 7;
    const torsoH = flapBottom - torsoTop;

    // Sleeves & hands (with cheerful periodic waving!)
    px(cx - 12, torsoTop + 1, 5, 16, spec.aoMain);
    px(cx - 12, torsoTop + 1, 1, 15, spec.aoShade);
    px(cx - 12, torsoTop + 16, 5, 2, spec.trim);
    px(cx - 11, torsoTop + 18, 4, 4, spec.skin);
    px(cx - 11, torsoTop + 21, 3, 1, spec.skinShade);

    if (waveActive) {
      // Raised waving right arm
      const waveShift = Math.sin(t * 0.018 + spec.phase) > 0 ? 1 : -1;
      px(cx + 7, torsoTop - 7, 5, 11, spec.aoMain);
      px(cx + 11, torsoTop - 7, 1, 10, spec.aoShade);
      px(cx + 7, torsoTop - 8, 5, 2, spec.trim);
      px(cx + 8 + waveShift, torsoTop - 12, 4, 4, spec.skin);
      px(cx + 8 + waveShift, torsoTop - 12, 1, 1, spec.skinShade);
    } else {
      px(cx + 7, torsoTop + 1, 5, 16, spec.aoMain);
      px(cx + 11, torsoTop + 1, 1, 15, spec.aoShade);
      px(cx + 7, torsoTop + 16, 5, 2, spec.trim);
      px(cx + 7, torsoTop + 18, 4, 4, spec.skin);
      px(cx + 8, torsoTop + 21, 3, 1, spec.skinShade);
    }

    // Main tunic torso + upper flowing skirt
    const waistY = torsoTop + 13;
    px(cx - 7, torsoTop, 14, 14, spec.aoMain);
    // Tapered waist for women's áo dài
    if (spec.waistTaper) {
      px(cx - 7, torsoTop + 8, 1, 5, spec.aoShade);
      px(cx + 6, torsoTop + 8, 1, 5, spec.aoShade);
      px(cx - 6, torsoTop + 9, 12, 4, spec.aoHighlight);
    } else {
      // Slightly broader dignified shoulders for Dad / tidy fit for Me
      px(cx - 8, torsoTop, 16, 13, spec.aoMain);
      px(cx - 8, torsoTop, 1, 13, spec.aoShade);
      px(cx + 7, torsoTop, 1, 13, spec.aoShade);
    }

    // Center subtle lighting panel
    px(cx - 3, torsoTop + 2, 6, torsoH - 4, spec.aoHighlight);

    // Lower flowing áo dài flap
    px(cx - 8, waistY, 16, flapBottom - waistY, spec.aoMain);
    px(cx - 8, waistY, 1, flapBottom - waistY, spec.aoShade);
    px(cx + 7, waistY, 1, flapBottom - waistY, spec.aoShade);
    // Side slit hint so trousers subtly peek cleanly
    px(cx - 8, flapBottom - 5, 1, 5, spec.aoShade);
    px(cx + 7, flapBottom - 5, 1, 5, spec.aoShade);

    // Traditional mandarin collar (Cổ trụ)
    px(cx - 4, torsoTop - 2, 8, 3, spec.aoMain);
    px(cx - 4, torsoTop - 2, 8, 1, spec.trim);
    px(cx - 4, torsoTop + 1, 8, 1, spec.aoShade);
    // Diagonal traditional placket buttons (Cúc tàu)
    px(cx + 1, torsoTop + 1, 1, 1, spec.trim);
    px(cx + 3, torsoTop + 3, 1, 1, spec.trim);
    px(cx + 3, torsoTop + 6, 1, 1, spec.trim);

    // Bottom hem gold/silver trim
    px(cx - 8, flapBottom - 1, 16, 1, spec.trim);

    // --- DECORATIVE TRADITIONAL MOTIFS (Hoạ tiết) ---
    if (spec.id === 'dad') {
      // Blue áo dài with subtle silver/gold cloud & diamond brocade
      drawMotifDiamond(cx - 3, torsoTop + 6, '#E2E8F0', '#FFD700');
      drawMotifDiamond(cx + 2, torsoTop + 14, '#CBD5E1', '#FFF2B2');
      drawMotifDiamond(cx - 4, torsoTop + 22, '#FFD700', '#E2E8F0');
      drawMotifDiamond(cx + 4, torsoTop + 26, '#E2E8F0', '#FFD700');
      // Subtle geometric shoulder stripes
      px(cx - 6, torsoTop + 2, 3, 1, '#93C5FD');
      px(cx + 3, torsoTop + 2, 3, 1, '#93C5FD');
    } else if (spec.id === 'mom') {
      // Red áo dài with elegant gold floral motifs (Hoa mai/cúc)
      drawMotifFlower(cx - 3, torsoTop + 9, '#FFD700', '#FFF2B2');
      drawMotifFlower(cx + 3, torsoTop + 16, '#F4C430', '#FFF2B2');
      drawMotifFlower(cx - 4, torsoTop + 24, '#FFD700', '#FFF6DC');
      drawMotifFlower(cx + 2, torsoTop + 29, '#FFD700', '#FFF2B2');
      // Gold leaf accents
      px(cx - 1, torsoTop + 12, 1, 2, '#F4C430');
      px(cx + 1, torsoTop + 20, 1, 2, '#FFD700');
    } else if (spec.id === 'sister') {
      // Yellow áo dài with delicate pastel-pink & gold floral patterns
      drawMotifFlower(cx + 3, torsoTop + 8, '#FF99B4', '#FFF2B2');
      drawMotifFlower(cx - 3, torsoTop + 16, '#FFB6C9', '#FFFFFF');
      drawMotifFlower(cx + 3, torsoTop + 24, '#FF8FA8', '#FFF2B2');
      drawMotifFlower(cx - 4, torsoTop + 28, '#FFF2B2', '#FF99B4');
      // Soft gold decorative dots
      px(cx - 1, torsoTop + 11, 1, 1, '#D97706');
      px(cx + 1, torsoTop + 20, 1, 1, '#D97706');
    } else if (spec.id === 'me') {
      // Cream-white áo dài with subtle gold trim/motifs (coin/cloud)
      drawMotifDiamond(cx - 3, torsoTop + 8, '#EAB308', '#FFFDF0');
      drawMotifDiamond(cx + 3, torsoTop + 16, '#F4C430', '#FFFFFF');
      drawMotifDiamond(cx - 3, torsoTop + 23, '#EAB308', '#FFF2B2');
      // Refined vertical gold chest border accent
      px(cx - 1, torsoTop + 2, 1, 12, '#F4C430');
    }

    // --- NECK ---
    px(cx - 2, h + 16, 4, 4, spec.skinShade);
    px(cx - 2, h + 17, 4, 2, spec.skin);

    // --- MOM'S THIN GOLD NECKLACE (gleaming!) ---
    if (spec.necklace) {
      px(cx - 3, h + 18, 1, 1, '#FFD700');
      px(cx - 2, h + 19, 1, 1, '#FFF2B2');
      px(cx - 1, h + 20, 2, 1, '#FFD700');
      px(cx + 1, h + 19, 1, 1, '#FFF2B2');
      px(cx + 2, h + 18, 1, 1, '#FFD700');
      // Tiny sparkling pendant
      px(cx, h + 21, 1, 1, '#FFFDF0');
    }

    // --- HEAD / FACE ---
    px(cx - 6, h + 5, 12, 12, spec.skin);
    px(cx - 7, h + 8, 1, 5, spec.skin); // Left ear
    px(cx + 6, h + 8, 1, 5, spec.skin); // Right ear
    px(cx - 6, h + 15, 12, 2, spec.skinShade); // Chin shadow

    // Warm rosy cheeks
    px(cx - 5, h + 11, 2, 1, '#F59E9E');
    px(cx + 3, h + 11, 2, 1, '#F59E9E');

    // Eyes (with natural blinking)
    if (blink) {
      px(cx - 4, h + 10, 2, 1, '#26181A');
      px(cx + 2, h + 10, 2, 1, '#26181A');
    } else {
      px(cx - 4, h + 9, 2, 2, '#1E1418');
      px(cx + 2, h + 9, 2, 2, '#1E1418');
      // Bright pixel eye glint
      px(cx - 4, h + 9, 1, 1, '#FFFFFF');
      px(cx + 2, h + 9, 1, 1, '#FFFFFF');
    }

    // Warm gentle smile
    px(cx - 2, h + 13, 4, 1, '#B84B55');
    px(cx - 3, h + 12, 1, 1, '#C9616A');
    px(cx + 2, h + 12, 1, 1, '#C9616A');

    // --- FRONT HAIR (Black hair for everyone) ---
    if (spec.id === 'dad') {
      // Short tidy black hair with gentle side part
      px(cx - 7, h + 1, 14, 5, '#141118');
      px(cx - 6, h, 12, 2, '#1B1722');
      px(cx - 7, h + 5, 2, 4, '#141118');
      px(cx + 5, h + 5, 2, 4, '#141118');
      // Bangs detail
      px(cx - 4, h + 5, 5, 2, '#141118');
      px(cx + 2, h + 5, 3, 1, '#141118');
      // Highlight
      px(cx - 3, h + 1, 5, 1, '#322C3D');
    } else if (spec.id === 'mom') {
      // Long sleek black hair framing face with graceful side part
      px(cx - 8, h + 2, 16, 4, '#141118');
      px(cx - 7, h, 14, 3, '#1B1722');
      px(cx - 8, h + 6, 3, 10, '#141118');
      px(cx + 5, h + 6, 3, 10, '#141118');
      // Soft swoop bangs
      px(cx - 5, h + 5, 4, 2, '#141118');
      px(cx + 2, h + 5, 3, 1, '#141118');
      // Glossy highlight
      px(cx - 4, h + 1, 6, 1, '#3B3447');
    } else if (spec.id === 'sister') {
      // Youthful long black hair with soft bangs & golden hair clip
      px(cx - 8, h + 2, 16, 4, '#141118');
      px(cx - 7, h, 14, 3, '#1B1722');
      px(cx - 8, h + 6, 2, 10, '#141118');
      px(cx + 6, h + 6, 2, 10, '#141118');
      // Cute bangs
      px(cx - 6, h + 5, 12, 2, '#141118');
      px(cx - 1, h + 6, 2, 1, spec.skin); // Light airy bang gap
      // Highlight & tiny gold hairpin
      px(cx - 4, h + 1, 6, 1, '#3B3447');
      px(cx + 4, h + 4, 2, 1, '#FFD700');
      px(cx + 5, h + 3, 1, 1, '#FFF2B2');
    } else {
      // Me (Con): Short modern neat black hair
      px(cx - 7, h + 2, 14, 4, '#141118');
      px(cx - 6, h, 12, 3, '#1B1722');
      px(cx - 2, h - 1, 3, 1, '#1B1722'); // Cute tiny hair tuft
      px(cx - 7, h + 5, 2, 4, '#141118');
      px(cx + 5, h + 5, 2, 4, '#141118');
      px(cx - 5, h + 5, 10, 2, '#141118');
      px(cx + 1, h + 6, 1, 1, spec.skin);
      // Hair sheen
      px(cx - 3, h + 1, 5, 1, '#322C3D');
    }
  }

  // Family sprite specifications
  const SPRITES = [
    {
      id: 'dad',
      x: 42,
      headTop: 22,
      phase: 0.0,
      longHair: false,
      waistTaper: false,
      necklace: false,
      skin: '#F8D2B0',
      skinShade: '#E0AC82',
      aoMain: '#1E64B4', // Blue áo dài (xanh nước biển)
      aoHighlight: '#3282D6',
      aoShade: '#11407A',
      trim: '#E2E8F0', // Silver/gold accents
      pantsMain: '#F5F1E6',
      pantsShade: '#CFC6B4',
      shoeColor: '#2A1D19',
      shoeHighlight: '#503A32',
    },
    {
      id: 'mom',
      x: 90,
      headTop: 26,
      phase: 1.55,
      longHair: true,
      waistTaper: true,
      necklace: true, // Thin gold necklace
      skin: '#FCE0C6',
      skinShade: '#E3B48F',
      aoMain: '#D92332', // Red áo dài
      aoHighlight: '#EE3E4C',
      aoShade: '#96121E',
      trim: '#FFD700', // Gold trim
      pantsMain: '#FFF4D8',
      pantsShade: '#DEC99D',
      shoeColor: '#7A1620',
      shoeHighlight: '#C92A3A',
    },
    {
      id: 'sister',
      x: 136,
      headTop: 28,
      phase: 3.1,
      longHair: true,
      waistTaper: true,
      necklace: false,
      skin: '#FDE4CE',
      skinShade: '#E4B894',
      aoMain: '#F4C430', // Yellow áo dài
      aoHighlight: '#FFE066',
      aoShade: '#C49210',
      trim: '#FFD700',
      pantsMain: '#FFFDF2',
      pantsShade: '#DDD4BE',
      shoeColor: '#B87A14',
      shoeHighlight: '#E6A935',
    },
    {
      id: 'me',
      x: 182,
      headTop: 30,
      phase: 4.65,
      longHair: false,
      waistTaper: false,
      necklace: false,
      skin: '#F8D6B8',
      skinShade: '#DFB08A',
      aoMain: '#F5EBD0', // Cream-white áo dài (trắng kem)
      aoHighlight: '#FFF9E8',
      aoShade: '#D4C39A',
      trim: '#EAB308', // Subtle gold trim
      pantsMain: '#23324A',
      pantsShade: '#141E2E',
      shoeColor: '#1E242E',
      shoeHighlight: '#3E4B5E',
    },
  ];

  // Sparkles floating gently around the family
  const sparkles = [
    { x: 64, y: 40, p: 0.4 },
    { x: 112, y: 34, p: 1.8 },
    { x: 158, y: 42, p: 3.0 },
    { x: 88, y: 47, p: 4.2 }, // Near mom's gold necklace
    { x: 40, y: 58, p: 2.3 },
    { x: 184, y: 60, p: 5.1 },
  ];

  // Floating hearts & sparkles rising between family members
  const hearts = [];
  let nextAmbientHeart = 900;

  // Individual hop & wave interaction state
  const animState = SPRITES.map((_, i) => ({
    hopStart: -10000,
    hopDur: 420,
    hopHeight: 6,
    nextAutoHop: 3000 + i * 1800,
    waveUntil: 0,
    nextAutoWave: 1500 + i * 1600,
  }));

  function spawnHeart(x, y, isSparkle = false) {
    hearts.push({
      x: x + (Math.random() - 0.5) * 8,
      y,
      vy: 0.24 + Math.random() * 0.16,
      life: 1,
      isSparkle,
      color: isSparkle
        ? (Math.random() > 0.4 ? '#FFD700' : '#FFFDF0')
        : (Math.random() > 0.45 ? '#FF4D6D' : '#FF85A1'),
      swayPhase: Math.random() * Math.PI * 2,
    });
  }

  function drawTinyHeart(x, y, color) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    px(rx - 2, ry - 1, 2, 2, color);
    px(rx + 1, ry - 1, 2, 2, color);
    px(rx - 1, ry, 3, 2, color);
    px(rx, ry + 2, 1, 1, color);
  }

  function triggerFamilyHop() {
    const now = performance.now();
    animState.forEach((s, i) => {
      s.hopStart = now + i * 70;
      s.hopHeight = 8;
      s.waveUntil = now + 950 + i * 80;
    });
    // Burst tiny hearts & sparkles rising between the 4 members
    [66, 113, 159].forEach((gx) => {
      spawnHeart(gx, 46, false);
      spawnHeart(gx, 52, true);
    });
    spawnHeart(90, 32, false);
    spawnHeart(136, 34, true);
    SoundEngine.playCoinBurst(false);
  }

  canvas.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerFamilyHop();
  });

  // Blink state per member
  const blinks = SPRITES.map((_, i) => ({
    nextAt: 2200 + i * 950 + Math.random() * 1600,
    until: 0,
  }));

  // Render crisp Vietnamese labels below portrait
  function renderLabels() {
    const container = document.getElementById('family-labels');
    container.innerHTML = '';
    CONFIG.familyMembers.forEach((m) => {
      const badge = document.createElement('div');
      badge.className = 'family-badge';
      badge.style.setProperty('--badge-color', m.color);
      badge.innerHTML = `
        <span class="family-badge-name">${m.name}</span>
        <span class="family-badge-role">${m.role}</span>
      `;
      container.appendChild(badge);
    });
  }

  function render(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackdrop(t);

    // Periodic tiny hearts / sparkles rising between family members
    if (t >= nextAmbientHeart) {
      const gaps = [66, 113, 159];
      const gx = gaps[Math.floor(Math.random() * gaps.length)];
      spawnHeart(gx, 50 + Math.random() * 6, Math.random() > 0.5);
      nextAmbientHeart = t + 1150 + Math.random() * 900;
    }

    SPRITES.forEach((spec, idx) => {
      const b = blinks[idx];
      if (t >= b.nextAt) {
        b.until = t + 145;
        b.nextAt = t + 2600 + Math.random() * 2800;
      }
      const isBlinking = t < b.until;

      const s = animState[idx];
      if (t >= s.nextAutoHop) {
        s.hopStart = t;
        s.hopHeight = 5;
        s.nextAutoHop = t + 5200 + Math.random() * 3400;
      }
      if (t >= s.nextAutoWave) {
        s.waveUntil = t + 1350;
        s.nextAutoWave = t + 4600 + Math.random() * 3000;
      }

      let hopOffset = 0;
      const elapsed = t - s.hopStart;
      if (elapsed >= 0 && elapsed < s.hopDur) {
        const p = elapsed / s.hopDur;
        hopOffset = -Math.sin(p * Math.PI) * s.hopHeight;
      }
      const waveActive = t < s.waveUntil;

      drawMember(spec, t, isBlinking, hopOffset, waveActive);
    });

    // Draw rising hearts & sparkles between members
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.y -= h.vy;
      h.x += Math.sin(t * 0.008 + h.swayPhase) * 0.14;
      h.life -= 0.011;
      if (h.life <= 0) {
        hearts.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, h.life));
      if (h.isSparkle) {
        const sx = Math.round(h.x);
        const sy = Math.round(h.y);
        px(sx, sy, 1, 1, '#FFFDF0');
        px(sx - 1, sy, 1, 1, h.color);
        px(sx + 1, sy, 1, 1, h.color);
        px(sx, sy - 1, 1, 1, h.color);
        px(sx, sy + 1, 1, 1, h.color);
      } else {
        drawTinyHeart(h.x, h.y, h.color);
      }
    }
    ctx.globalAlpha = 1;

    // Subtle floating gold sparkles
    sparkles.forEach((s) => {
      const wave = Math.sin(t * 0.005 + s.p);
      if (wave > 0.55) {
        const y = Math.round(s.y - wave * 3);
        px(s.x, y, 1, 1, '#FFFDF0');
        if (wave > 0.82) {
          px(s.x - 1, y, 1, 1, '#FFD700');
          px(s.x + 1, y, 1, 1, '#FFD700');
          px(s.x, y - 1, 1, 1, '#FFD700');
          px(s.x, y + 1, 1, 1, '#FFD700');
        }
      }
    });
  }

  renderLabels();
  return { render };
})();

/* =====================================================================
   BACKGROUND CANVAS (Twinkling Stars & Drifting Golden Hoa Mai Petals)
   ===================================================================== */
const BackgroundFX = (() => {
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  let stars = [];
  let petals = [];

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    if (stars.length === 0) {
      for (let i = 0; i < CONFIG.fx.starCount; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.85,
          size: Math.random() > 0.72 ? 3 : 2,
          phase: Math.random() * Math.PI * 2,
          speed: 0.0018 + Math.random() * 0.0032,
          color: Math.random() > 0.3 ? '#FFD700' : '#FFF2B2',
        });
      }
    }
    if (petals.length === 0) {
      for (let i = 0; i < CONFIG.fx.sparkleDustCount; i++) {
        petals.push(createPetal(true));
      }
    }
  }

  function createPetal(randomY = false) {
    return {
      x: Math.random() * (W || 1200),
      y: randomY ? Math.random() * (H || 800) : -12,
      vy: 0.3 + Math.random() * 0.5,
      swayAmp: 0.4 + Math.random() * 0.8,
      swaySpeed: 0.0012 + Math.random() * 0.0018,
      phase: Math.random() * Math.PI * 2,
      size: Math.random() > 0.5 ? 3 : 2,
      isCrossSparkle: Math.random() > 0.5,
      color: Math.random() > 0.45 ? '#FFD700' : '#FFF2B2',
    };
  }

  function updateAndRender(t, dt) {
    ctx.clearRect(0, 0, W, H);

    // Twinkling stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const a = 0.2 + 0.8 * Math.abs(Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = a * 0.7;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }

    // Soft drifting golden sparkles (New Year 2027)
    const step = dt / 16.67;
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.y += p.vy * step;
      p.x += Math.sin(t * p.swaySpeed + p.phase) * p.swayAmp * step;
      if (p.y > H + 16) {
        petals[i] = createPetal(false);
      }
      ctx.globalAlpha = 0.7;
      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      if (p.isCrossSparkle) {
        const s = 2;
        ctx.fillStyle = '#FFFDF0';
        ctx.fillRect(rx, ry, s, s);
        ctx.fillStyle = p.color;
        ctx.fillRect(rx, ry - s, s, s);
        ctx.fillRect(rx - s, ry, s, s);
        ctx.fillRect(rx + s, ry, s, s);
        ctx.fillRect(rx, ry + s, s, s);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(rx, ry, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  resize();
  return { resize, updateAndRender };
})();

/* =====================================================================
   TOP-LEVEL FIXED OVERLAY FX CANVAS (z-index: 20, pointer-events: none)
   Renders ALL Fireworks, Lucky Money / Lì Xì, and Bursting Spinning Gold Coins
   ===================================================================== */
const CelebrationFX = (() => {
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;

  const rockets = [];
  const sparks = [];
  const coins = [];
  const moneyItems = [];
  let nextAmbientFirework = 300;
  let nextAmbientCoinBurst = 2800;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;
  }

  function pickColor() {
    const arr = CONFIG.palette.fireworks;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Launch a crisp pixel firework rocket
  function launchRocket(customX, customTargetY, playAudio = true) {
    const x = customX ?? W * (0.08 + Math.random() * 0.84);
    const targetY = customTargetY ?? H * (0.1 + Math.random() * 0.34);
    const styles = ['radial', 'willow', 'multipop'];
    const style = styles[Math.floor(Math.random() * styles.length)];
    const primary = pickColor();
    const secondary = Math.random() > 0.35 ? pickColor() : '#FFFDF0';
    rockets.push({
      x,
      y: H + 8,
      vx: (Math.random() - 0.5) * 1.4,
      vy: -(9.5 + Math.random() * 3.8),
      targetY,
      color: primary,
      secondary,
      style,
      trail: [],
    });
    if (playAudio && Math.random() > 0.35) {
      SoundEngine.playLaunch();
    }
  }

  function explodeFirework(r, isSubPop = false) {
    const count = isSubPop
      ? 10
      : r.style === 'willow'
        ? 42
        : r.style === 'multipop'
          ? 28
          : 38;
    const baseSpeed = isSubPop ? 1.8 : r.style === 'willow' ? 3.2 : 4.2;

    for (let i = 0; i < count; i++) {
      if (sparks.length >= CONFIG.fx.maxFireworkParticles) {
        sparks.shift();
      }
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = baseSpeed * (0.45 + Math.random() * 0.85);
      const color = i % 3 === 0 ? r.secondary : r.color;
      sparks.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: r.style === 'willow' ? 0.068 : 0.052,
        drag: r.style === 'willow' ? 0.962 : 0.955,
        life: 1,
        decay: isSubPop
          ? 0.024 + Math.random() * 0.015
          : r.style === 'willow'
            ? 0.009 + Math.random() * 0.006
            : 0.015 + Math.random() * 0.01,
        size: isSubPop ? 3 : Math.random() > 0.55 ? 4 : 3,
        color,
        trail: [],
        canSubPop: !isSubPop && r.style === 'multipop' && i % 7 === 0,
      });
    }

    // Center flash pop
    if (!isSubPop) {
      sparks.push({
        x: r.x,
        y: r.y,
        vx: 0,
        vy: 0,
        gravity: 0,
        drag: 1,
        life: 1,
        decay: 0.09,
        size: 10,
        color: '#FFFDF0',
        trail: [],
        canSubPop: false,
      });
      SoundEngine.playFireworkPop(r.style === 'willow' || r.style === 'multipop');
    }
  }

  // Create a spinning pixel gold coin
  function spawnCoin(x, y, vx, vy, ambient = false) {
    coins.push({
      x,
      y,
      vx,
      vy,
      gravity: ambient ? 0.045 : 0.22,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: 0.12 + Math.random() * 0.1,
      scale: Math.random() > 0.45 ? 1 : 0.8,
      ambient,
      maxVy: ambient ? 2.4 + Math.random() * 1.4 : 8.5,
      swayPhase: Math.random() * Math.PI * 2,
    });
  }

  // Burst coins outward & upward from center/bottom
  function burstCoins(count = 24, originX = W * 0.5, originY = H * 0.78) {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.6;
      const vx = spread * (5 + Math.random() * 7);
      const vy = -(6.5 + Math.random() * 8.5);
      spawnCoin(originX + (Math.random() - 0.5) * 80, originY, vx, vy, false);
    }
  }

  // Create a falling pixel cash bill (New Year 2027)
  function spawnMoneyItem(randomY = false, burstFromTop = false) {
    return {
      x: Math.random() * (W || 1200),
      y: randomY ? Math.random() * (H || 800) : burstFromTop ? -20 - Math.random() * 160 : -24,
      vy: 1.0 + Math.random() * 1.25,
      vx: (Math.random() - 0.5) * 0.55,
      swayAmp: 0.8 + Math.random() * 1.3,
      swaySpeed: 0.0018 + Math.random() * 0.002,
      phase: Math.random() * Math.PI * 2,
      flipPhase: Math.random() * Math.PI * 2,
      flipSpeed: 0.045 + Math.random() * 0.035,
      isEnvelope: false,
      extra: burstFromTop,
    };
  }

  // Draw crisp 4-frame spinning pixel gold coin
  function drawGoldCoin(c) {
    const phase = Math.abs(Math.cos(c.spin));
    const pxS = Math.max(2, Math.round(CONFIG.fx.pixelSize * c.scale));
    const rx = Math.round(c.x);
    const ry = Math.round(c.y);

    if (phase > 0.72) {
      // Full round coin
      ctx.fillStyle = '#B8860B';
      ctx.fillRect(rx - pxS, ry - pxS * 2, pxS * 2, pxS * 4);
      ctx.fillRect(rx - pxS * 2, ry - pxS, pxS * 4, pxS * 2);

      ctx.fillStyle = '#FFD700';
      ctx.fillRect(rx - pxS, ry - pxS, pxS * 2, pxS * 2);
      ctx.fillRect(rx - pxS, Math.round(ry - pxS * 1.5), pxS * 2, Math.round(pxS * 3));

      // Shiny metallic inner square + specular glint
      ctx.fillStyle = '#FFF2B2';
      ctx.fillRect(rx - pxS, ry - pxS, pxS, pxS);
      ctx.fillStyle = '#B8860B';
      ctx.fillRect(rx, ry, Math.max(1, pxS - 1), Math.max(1, pxS - 1));
    } else if (phase > 0.32) {
      // 3/4 spin coin
      ctx.fillStyle = '#B8860B';
      ctx.fillRect(rx - pxS, ry - pxS * 2, pxS * 2, pxS * 4);
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(rx - Math.round(pxS * 0.5), ry - pxS * 1.5, pxS, pxS * 3);
      ctx.fillStyle = '#FFF2B2';
      ctx.fillRect(rx - Math.round(pxS * 0.5), ry - pxS, Math.max(1, pxS - 1), pxS);
    } else {
      // Thin gleaming edge
      ctx.fillStyle = '#FFF2B2';
      ctx.fillRect(rx, ry - pxS * 2, Math.max(2, pxS - 1), pxS * 4);
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(rx, ry - pxS, Math.max(2, pxS - 1), pxS * 2);
    }
  }

  // Draw pixel red lucky envelope (lì xì)
  function drawEnvelope(m) {
    const x = Math.round(m.x);
    const y = Math.round(m.y);
    const wScale = 0.45 + 0.55 * Math.abs(Math.cos(m.flipPhase));
    const w = Math.max(4, Math.round(14 * wScale));
    const h = 20;
    const ox = x - Math.round(w / 2);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(ox + 2, y + 2, w, h);

    // Red envelope body
    ctx.fillStyle = '#D92332';
    ctx.fillRect(ox, y, w, h);

    // Gold border trim
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(ox, y, w, 2);
    ctx.fillRect(ox, y + h - 2, w, 2);
    ctx.fillRect(ox, y + 5, w, 2); // Envelope flap line

    // Center gold seal/coin emblem
    if (w >= 8) {
      ctx.fillStyle = '#FFF2B2';
      ctx.fillRect(x - 2, y + 7, 4, 4);
      ctx.fillStyle = '#D92332';
      ctx.fillRect(x - 1, y + 8, 2, 2);
    }
  }

  // Draw pixel festive banknote (tờ tiền may mắn)
  function drawBanknote(m) {
    const x = Math.round(m.x);
    const y = Math.round(m.y);
    const hScale = 0.5 + 0.5 * Math.abs(Math.cos(m.flipPhase));
    const w = 22;
    const h = Math.max(4, Math.round(11 * hScale));
    const oy = y - Math.round(h / 2);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x - 10, oy + 2, w, h);

    // Emerald-mint lucky banknote body
    ctx.fillStyle = '#15803D';
    ctx.fillRect(x - 11, oy, w, h);

    // Crisp inner light mint frame
    ctx.fillStyle = '#86EFAC';
    ctx.fillRect(x - 9, oy + 1, w - 4, Math.max(2, h - 2));

    // Gold center seal & denomination band
    ctx.fillStyle = '#166534';
    ctx.fillRect(x - 7, oy + 2, w - 8, Math.max(1, h - 4));
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(x - 2, oy + 2, 4, Math.max(1, h - 4));
  }

  // Big interactive celebration volley!
  function triggerMegaCelebration() {
    // Launch a wide volley of multicolor fireworks
    for (let i = 0; i < CONFIG.fx.celebrationBurstVolley; i++) {
      const targetX = W * (0.1 + (i / (CONFIG.fx.celebrationBurstVolley - 1)) * 0.8 + (Math.random() - 0.5) * 0.08);
      const targetY = H * (0.1 + Math.random() * 0.3);
      window.setTimeout(() => {
        launchRocket(targetX, targetY, true);
      }, i * 110);
    }

    // Burst shiny gold coins outward from center/bottom
    burstCoins(CONFIG.fx.celebrationBurstCoins, W * 0.5, H * 0.8);
    burstCoins(14, W * 0.25, H * 0.88);
    burstCoins(14, W * 0.75, H * 0.88);

    // Shower extra lucky envelopes & banknotes
    for (let i = 0; i < CONFIG.fx.celebrationBurstMoney; i++) {
      moneyItems.push(spawnMoneyItem(false, true));
    }

    // Audio celebration
    SoundEngine.playFanfare();
    window.setTimeout(() => SoundEngine.playCoinBurst(true), 120);
  }

  // Initialize continuous joyful scene right away
  function seedInitial() {
    for (let i = 0; i < CONFIG.fx.fallingMoneyCount; i++) {
      moneyItems.push(spawnMoneyItem(true, false));
    }
    for (let i = 0; i < CONFIG.fx.ambientCoinCount; i++) {
      spawnCoin(
        Math.random() * W,
        Math.random() * H,
        (Math.random() - 0.5) * 0.6,
        0.9 + Math.random() * 1.4,
        true
      );
    }
    // Immediate opening fireworks volley!
    launchRocket(W * 0.22, H * 0.2, false);
    launchRocket(W * 0.52, H * 0.16, false);
    launchRocket(W * 0.78, H * 0.24, false);
    burstCoins(22, W * 0.5, H * 0.84);
  }

  function updateAndRender(t, dt) {
    ctx.clearRect(0, 0, W, H);
    const step = Math.min(2.2, dt / 16.67);

    // Continuous ambient fireworks
    if (t >= nextAmbientFirework) {
      launchRocket(undefined, undefined, true);
      if (Math.random() > 0.62) {
        launchRocket(undefined, undefined, false);
      }
      nextAmbientFirework = t + CONFIG.fx.ambientFireworkIntervalMs + (Math.random() * 520 - 160);
    }

    // Periodic ambient gold coin burst from bottom
    if (t >= nextAmbientCoinBurst) {
      burstCoins(10, W * (0.2 + Math.random() * 0.6), H * 0.96);
      SoundEngine.playCoinBurst(false);
      nextAmbientCoinBurst = t + 3400 + Math.random() * 2400;
    }

    // --- Rockets ---
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 6) r.trail.shift();

      r.x += r.vx * step;
      r.y += r.vy * step;
      r.vy += 0.14 * step;

      // Draw rocket pixel trail
      for (let j = 0; j < r.trail.length; j++) {
        const pt = r.trail[j];
        ctx.globalAlpha = (j + 1) / r.trail.length * 0.75;
        ctx.fillStyle = r.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFFDF0';
      ctx.fillRect(Math.round(r.x) - 1, Math.round(r.y) - 1, 4, 4);

      if (r.y <= r.targetY || r.vy >= -0.4) {
        explodeFirework(r, false);
        rockets.splice(i, 1);
      }
    }

    // --- Firework Sparks ---
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      if (s.size <= 4) {
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 4) s.trail.shift();
      }

      s.vx *= Math.pow(s.drag, step);
      s.vy = s.vy * Math.pow(s.drag, step) + s.gravity * step;
      s.x += s.vx * step;
      s.y += s.vy * step;
      s.life -= s.decay * step;

      if (s.canSubPop && s.life < 0.45) {
        s.canSubPop = false;
        explodeFirework(
          { x: s.x, y: s.y, color: s.color, secondary: '#FFFDF0', style: 'radial' },
          true
        );
      }

      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      // Draw drooping trail pixels
      for (let j = 0; j < s.trail.length; j++) {
        const pt = s.trail[j];
        ctx.globalAlpha = s.life * ((j + 1) / s.trail.length) * 0.55;
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 3, 3);
      }

      ctx.globalAlpha = Math.max(0, Math.min(1, s.life));
      ctx.fillStyle = s.life > 0.78 && Math.random() > 0.65 ? '#FFFDF0' : s.color;
      ctx.fillRect(
        Math.round(s.x - s.size / 2),
        Math.round(s.y - s.size / 2),
        s.size,
        s.size
      );
    }

    ctx.globalAlpha = 1;

    // --- Falling Cash Bills ---
    for (let i = moneyItems.length - 1; i >= 0; i--) {
      const m = moneyItems[i];
      m.y += m.vy * step;
      m.x += (m.vx + Math.sin(t * m.swaySpeed + m.phase) * m.swayAmp) * step;
      m.flipPhase += m.flipSpeed * step;

      if (m.y > H + 30) {
        if (m.extra) {
          moneyItems.splice(i, 1);
          continue;
        }
        moneyItems[i] = spawnMoneyItem(false, false);
      }

      drawBanknote(m);
    }

    // --- Shiny Spinning Gold Coins ---
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.spin += c.spinSpeed * step;
      if (c.ambient) {
        c.vy = Math.min(c.maxVy, c.vy + c.gravity * 0.25 * step);
        c.x += (c.vx + Math.sin(t * 0.002 + c.swayPhase) * 0.45) * step;
        c.y += c.vy * step;
        if (c.y > H + 20) {
          c.y = -18;
          c.x = Math.random() * W;
          c.vy = 0.9 + Math.random() * 1.4;
        }
      } else {
        c.vy = Math.min(c.maxVy, c.vy + c.gravity * step);
        c.vx *= 0.992;
        c.x += c.vx * step;
        c.y += c.vy * step;
        if (c.y > H + 36) {
          coins.splice(i, 1);
          continue;
        }
      }
      drawGoldCoin(c);
    }
  }

  resize();
  seedInitial();

  return {
    resize,
    updateAndRender,
    triggerMegaCelebration,
  };
})();

/* =====================================================================
   TYPEWRITER WISH DIALOG
   Smooth ~30ms/char reveal; click/tap dialog to reveal full text immediately.
   ===================================================================== */
const WishDialog = (() => {
  const card = document.getElementById('wish-dialog');
  const typedEl = document.getElementById('wish-typed');
  const cursorEl = document.getElementById('wish-cursor');
  const arrowEl = document.getElementById('continue-arrow');
  const hintEl = document.getElementById('dialog-hint');

  const fullText = CONFIG.wishMessage;
  let index = 0;
  let timer = null;
  let finished = false;

  function finishImmediately() {
    if (finished) return;
    finished = true;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    typedEl.textContent = fullText;
    cursorEl.classList.add('is-hidden');
    arrowEl.classList.add('is-visible');
    hintEl.textContent = 'Chúc mừng năm mới!';
  }

  function step() {
    if (finished) return;
    if (index < fullText.length) {
      const ch = fullText[index];
      typedEl.textContent += ch;
      if (ch.trim().length > 0 && index % 2 === 0) {
        SoundEngine.playTypeBlip(index);
      }
      index++;
      timer = window.setTimeout(step, CONFIG.typewriterSpeedMs);
    } else {
      finishImmediately();
    }
  }

  card.addEventListener('click', () => {
    if (!finished) {
      finishImmediately();
    }
  });
  card.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !finished) {
      e.preventDefault();
      finishImmediately();
    }
  });

  // Start typing smoothly right after load
  timer = window.setTimeout(step, 380);
  return { finishImmediately };
})();

/* =====================================================================
   UI CONTROLS & MAIN 60FPS ANIMATION LOOP
   ===================================================================== */
(() => {
  const soundBtn = document.getElementById('sound-toggle');
  const soundLabel = document.getElementById('sound-label');
  const celebrateBtn = document.getElementById('celebrate-btn');

  function updateSoundUI(isOn) {
    soundBtn.classList.toggle('is-on', isOn);
    soundBtn.setAttribute('aria-pressed', String(isOn));
    soundLabel.textContent = isOn ? 'ON' : 'OFF';
  }

  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOn = SoundEngine.toggle();
    updateSoundUI(isOn);
  });

  celebrateBtn.addEventListener('click', () => {
    if (!SoundEngine.isUnlocked()) {
      const isOn = SoundEngine.unlockAndEnable(false);
      updateSoundUI(isOn);
    }
    CelebrationFX.triggerMegaCelebration();
  });

  // Smoothly initialize Web Audio API on the user's first click/tap anywhere
  function handleFirstGesture(e) {
    if (e.target.closest('#sound-toggle')) return;
    if (!SoundEngine.isUnlocked()) {
      const isOn = SoundEngine.unlockAndEnable(true);
      updateSoundUI(isOn);
    }
    window.removeEventListener('pointerdown', handleFirstGesture);
    window.removeEventListener('keydown', handleFirstGesture);
  }
  window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
  window.addEventListener('keydown', handleFirstGesture, { passive: true });

  // Handle viewport resize cleanly
  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(() => {
      BackgroundFX.resize();
      CelebrationFX.resize();
      resizeRaf = null;
    });
  });

  // Main 60fps render loop
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(50, Math.max(4, now - lastTime));
    lastTime = now;

    BackgroundFX.updateAndRender(now, dt);
    FamilyPortrait.render(now);
    CelebrationFX.updateAndRender(now, dt);

    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
