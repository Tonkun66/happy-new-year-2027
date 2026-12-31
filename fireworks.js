/**
 * Night Sky Fireworks Engine + Procedural Web Audio Firework Sound
 * Optimized for 60fps on iPhone, iPad, and Desktop Safari/Chrome
 */
(function () {
  const canvas = document.getElementById('sky-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Warm midnight fireworks palette (champagne gold, amber, rose gold, ivory, coral, starlight)
  const PALETTES = [
    ['#fff4d2', '#f7d47c', '#e6a94e'], // Champagne gold
    ['#fff0e8', '#f9b49b', '#e87a64'], // Warm rose coral
    ['#ffffff', '#ffe5a3', '#f4c26b'], // Golden willow
    ['#fff6e5', '#f5c7b8', '#d98b7e'], // Rose gold
    ['#eef6ff', '#c9e0ff', '#f7dc94'], // Starlight silver & gold
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let rockets = [];
  let particles = [];
  let autoLaunchTimer = 0;
  let autoLaunchEnabled = false;
  let active = true;
  let soundEnabled = false;
  let audioCtx = null;
  let noiseBuffer = null;

  function initAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();

      // Create reusable white noise buffer for realistic crackle & boom
      const sampleRate = audioCtx.sampleRate;
      const length = sampleRate * 1.6;
      noiseBuffer = audioCtx.createBuffer(1, length, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playLaunchSound(xRatio) {
    if (!soundEnabled || !audioCtx || !noiseBuffer) return;
    const now = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.35);
    filter.Q.value = 3.2;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.032, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);

    src.connect(filter);
    filter.connect(gain);

    if (audioCtx.createStereoPanner) {
      const panner = audioCtx.createStereoPanner();
      panner.pan.value = (xRatio - 0.5) * 1.2;
      gain.connect(panner);
      panner.connect(audioCtx.destination);
    } else {
      gain.connect(audioCtx.destination);
    }

    src.start(now);
    src.stop(now + 0.4);
  }

  function playBurstSound(xRatio, intensity = 1) {
    if (!soundEnabled || !audioCtx || !noiseBuffer) return;
    const now = audioCtx.currentTime;

    // 1. Warm distant low boom
    const osc = audioCtx.createOscillator();
    const oscGain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.32);

    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.11 * intensity, now + 0.015);
    oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);

    osc.connect(oscGain);
    oscGain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.4);

    // 2. Soft firework crackle / air burst
    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.65);

    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.095 * intensity, now + 0.012);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.72);

    noise.connect(filter);
    filter.connect(nGain);

    if (audioCtx.createStereoPanner) {
      const panner = audioCtx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, (xRatio - 0.5) * 1.4));
      nGain.connect(panner);
      panner.connect(audioCtx.destination);
    } else {
      nGain.connect(audioCtx.destination);
    }

    noise.start(now);
    noise.stop(now + 0.75);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
  }

  function buildStars() {
    const count = Math.min(130, Math.floor((width * height) / 9500));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.85,
        r: Math.random() * 1.35 + 0.35,
        baseAlpha: Math.random() * 0.55 + 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.018 + 0.006,
      });
    }
  }

  function launchRocket(targetX, targetY, style) {
    const startX = targetX !== undefined
      ? targetX + (Math.random() - 0.5) * 60
      : width * (0.14 + Math.random() * 0.72);
    const tx = targetX !== undefined ? targetX : startX + (Math.random() - 0.5) * 90;
    const ty = targetY !== undefined ? targetY : height * (0.14 + Math.random() * 0.34);

    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const burstStyle = style || ['chrysanthemum', 'willow', 'peony', 'double', 'heart'][
      Math.random() < 0.14 ? 4 : Math.floor(Math.random() * 4)
    ];

    const dx = tx - startX;
    const dy = ty - height;
    const frames = 34 + Math.random() * 14;

    rockets.push({
      x: startX,
      y: height + 10,
      vx: dx / frames,
      vy: dy / frames,
      targetY: ty,
      palette,
      style: burstStyle,
      trail: [],
    });

    playLaunchSound(tx / Math.max(width, 1));
  }

  function explode(rocket) {
    const { x, y, palette, style } = rocket;
    const isMobile = width < 640;
    const scale = isMobile ? 0.8 : 1;

    playBurstSound(x / Math.max(width, 1), style === 'willow' ? 1.1 : 0.9);

    if (style === 'heart') {
      const count = isMobile ? 48 : 68;
      for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const speed = (0.19 + Math.random() * 0.03) * scale;
        particles.push({
          x,
          y,
          vx: hx * speed,
          vy: hy * speed,
          color: palette[i % palette.length],
          alpha: 1,
          decay: 0.011 + Math.random() * 0.006,
          gravity: 0.032,
          friction: 0.965,
          size: 2.1,
          twinkle: true,
          trail: [],
        });
      }
      return;
    }

    const count = style === 'willow'
      ? (isMobile ? 54 : 84)
      : style === 'double'
        ? (isMobile ? 60 : 92)
        : (isMobile ? 48 : 74);

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      let speed = (2.2 + Math.random() * 3.8) * scale;
      if (style === 'double') {
        speed = (i % 2 === 0 ? 4.4 : 2.3) * scale + (Math.random() - 0.5) * 0.5;
      } else if (style === 'willow') {
        speed = (1.8 + Math.random() * 3.2) * scale;
      }

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        decay: style === 'willow' ? 0.0085 + Math.random() * 0.005 : 0.013 + Math.random() * 0.009,
        gravity: style === 'willow' ? 0.055 : 0.04,
        friction: style === 'willow' ? 0.975 : 0.962,
        size: style === 'willow' ? 1.8 : 2.1,
        twinkle: style === 'chrysanthemum' || style === 'willow',
        trail: [],
      });
    }
  }

  function step() {
    if (!active) return;
    requestAnimationFrame(step);

    // Clear with translucent night sky fill so trails glow softly without muddy artifacts
    ctx.clearRect(0, 0, width, height);

    // 1. Twinkling stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.phase += s.speed;
      const a = s.baseAlpha + Math.sin(s.phase) * 0.22;
      ctx.fillStyle = `rgba(255, 248, 232, ${Math.max(0.08, a)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Ambient periodic fireworks
    if (autoLaunchEnabled) {
      autoLaunchTimer++;
      const interval = width < 640 ? 115 : 85;
      if (autoLaunchTimer >= interval && rockets.length < 4 && particles.length < 420) {
        autoLaunchTimer = 0;
        launchRocket();
      }
    }

    // 3. Update & draw ascending rockets
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 9) r.trail.shift();

      r.x += r.vx;
      r.y += r.vy;

      // Draw comet tail
      for (let t = 0; t < r.trail.length; t++) {
        const pt = r.trail[t];
        const ratio = (t + 1) / r.trail.length;
        ctx.fillStyle = `rgba(248, 224, 160, ${ratio * 0.65})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ratio * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (r.y <= r.targetY) {
        explode(r);
        rockets.splice(i, 1);
      }
    }

    // 4. Update & draw burst particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.shift();

      p.vx *= p.friction;
      p.vy *= p.friction;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0.02) {
        particles.splice(i, 1);
        continue;
      }

      const flicker = p.twinkle && Math.random() < 0.25 ? 0.55 : 1;
      const drawAlpha = p.alpha * flicker;

      if (p.trail.length > 1) {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = drawAlpha * 0.45;
        ctx.lineWidth = p.size * 0.75;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let t = 1; t < p.trail.length; t++) {
          ctx.lineTo(p.trail[t].x, p.trail[t].y);
        }
        ctx.stroke();
      }

      ctx.globalAlpha = drawAlpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function launchVolley(count = 5) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const tx = width * (0.16 + (0.68 * i) / Math.max(count - 1, 1)) + (Math.random() - 0.5) * 40;
        const ty = height * (0.16 + Math.random() * 0.24);
        launchRocket(tx, ty, i === Math.floor(count / 2) ? 'heart' : undefined);
      }, i * 240);
    }
  }

  function launchFinale() {
    const total = 10;
    for (let i = 0; i < total; i++) {
      setTimeout(() => {
        const tx = width * (0.12 + Math.random() * 0.76);
        const ty = height * (0.13 + Math.random() * 0.3);
        const style = i === total - 1 || i === 4 ? 'heart' : (i % 2 === 0 ? 'willow' : 'double');
        launchRocket(tx, ty, style);
      }, i * 220);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      active = false;
    } else {
      active = true;
      requestAnimationFrame(step);
    }
  });

  window.addEventListener('resize', resize, { passive: true });
  resize();
  requestAnimationFrame(step);

  window.FireworksEngine = {
    launchAt(x, y, style) {
      launchRocket(x, y, style);
    },
    launchVolley,
    launchFinale,
    setAutoLaunch(enabled) {
      autoLaunchEnabled = Boolean(enabled);
      if (!autoLaunchEnabled) {
        rockets = [];
      }
    },
    setSoundEnabled(enabled) {
      soundEnabled = Boolean(enabled);
      if (soundEnabled) initAudio();
      return soundEnabled;
    },
    isSoundEnabled() {
      return soundEnabled;
    },
  };
})();
