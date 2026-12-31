/**
 * Happy New Year 2027 — Firework Catch Mini-Game, Instant Celebration Message Pop-up & Touch Gallery
 */
(function () {
  const content = window.HNY_CONTENT || {};
  const fw = window.FireworksEngine;

  let allItems = [];
  let filteredItems = [];
  let currentFilter = 'all';
  let currentIndex = -1;

  // Mini-game state
  let unlockedCount = 0;
  let nextUnlockIndex = 0;
  let gamePhase = 'intro'; // 'intro' | 'playing' | 'ready' | 'celebrating'

  // DOM Elements
  const body = document.body;
  const introCurtain = document.getElementById('intro-curtain');
  const btnOpenCard = document.getElementById('btn-open-card');
  const topControls = document.getElementById('top-controls');
  const btnSound = document.getElementById('btn-sound');
  const btnLaunchBurst = document.getElementById('btn-launch-burst');

  const gameHud = document.getElementById('game-hud');
  const hudCounter = document.getElementById('hud-counter');
  const hudDots = document.getElementById('hud-dots');
  const orbField = document.getElementById('orb-field');
  const gameFooter = document.getElementById('game-footer');
  const btnSkipGame = document.getElementById('btn-skip-game');

  const readyCard = document.getElementById('ready-card');
  const btnLaunchFinale = document.getElementById('btn-launch-finale');

  const celebrationPopup = document.getElementById('celebration-popup');
  const btnMoreFireworks = document.getElementById('btn-more-fireworks');
  const btnViewMemories = document.getElementById('btn-view-memories');

  const memoriesSection = document.getElementById('memories');
  const galleryGrid = document.getElementById('gallery-grid');
  const btnReplayGame = document.getElementById('btn-replay-game');

  // Unlock Modal
  const unlockModal = document.getElementById('unlock-modal');
  const unlockBackdrop = document.getElementById('unlock-backdrop');
  const unlockBadge = document.getElementById('unlock-badge');
  const unlockMediaBox = document.getElementById('unlock-media-box');
  const btnCollectMemory = document.getElementById('btn-collect-memory');
  const btnCollectText = document.getElementById('btn-collect-text');

  // Lightbox
  const lightbox = document.getElementById('lightbox');
  const lightboxBackdrop = document.getElementById('lightbox-backdrop');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const lightboxMediaWrap = document.getElementById('lightbox-media-wrap');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxStage = document.getElementById('lightbox-stage');

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && typeof value === 'string') el.textContent = value;
  }

  function hydrateContent() {
    if (content.intro) {
      setText('intro-date', content.intro.dateLabel);
      setText('intro-title', content.intro.title);
      setText('intro-year', content.intro.year);
      setText('intro-to', content.intro.toLabel);
      setText('intro-btn-text', content.intro.buttonText);
      setText('intro-hint', content.intro.soundHint);
    }
    if (content.game) {
      setText('hud-prompt', content.game.prompt);
      setText('ready-title', content.game.readyTitle);
      setText('ready-subtitle', content.game.readySubtitle);
      setText('btn-launch-finale-text', content.game.launchButton);
      setText('btn-skip-game', content.game.skipText);
    }
    if (content.celebration) {
      setText('celeb-eyebrow', content.celebration.eyebrow);
      setText('celeb-message', content.celebration.message);
      setText('btn-more-fireworks-text', content.celebration.moreFireworksBtn);
      setText('btn-view-memories-text', content.celebration.viewMemoriesBtn);
    }
    if (content.gallery) {
      setText('gallery-eyebrow', content.gallery.eyebrow);
      setText('gallery-title', content.gallery.title);
      setText('btn-replay-game-text', content.gallery.replayGameBtn);
    }
  }

  function formatDuration(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  // ---------- Mini-Game: Firework Catch ----------
  function buildHudDots() {
    hudDots.innerHTML = '';
    for (let i = 0; i < allItems.length; i++) {
      const dot = document.createElement('span');
      dot.className = 'hud-dot' + (i < unlockedCount ? ' is-lit' : '');
      hudDots.appendChild(dot);
    }
    hudCounter.textContent = `ปลดล็อกแล้ว ${unlockedCount} / ${allItems.length}`;
  }

  function clearOrbs() {
    orbField.innerHTML = '';
  }

  function spawnOrbs() {
    clearOrbs();
    if (gamePhase !== 'playing') return;

    const remaining = allItems.length - unlockedCount;
    if (remaining <= 0) {
      enterReadyPhase();
      return;
    }

    // Show 3 glowing orbs at a time (or fewer if near the end) in well-spaced safe zones
    const countToSpawn = Math.min(3, remaining);
    const positions = [
      { x: 24 + Math.random() * 12, y: 34 + Math.random() * 14 },
      { x: 64 + Math.random() * 14, y: 30 + Math.random() * 16 },
      { x: 42 + Math.random() * 18, y: 56 + Math.random() * 14 },
    ];
    // Shuffle slots so it feels organic
    positions.sort(() => Math.random() - 0.5);

    for (let i = 0; i < countToSpawn; i++) {
      const pos = positions[i];
      const upcomingItem = allItems[nextUnlockIndex];
      const isVideoHint = i === 0 && upcomingItem && upcomingItem.type === 'video';

      const orb = document.createElement('button');
      orb.type = 'button';
      orb.className = 'sky-orb' + (isVideoHint ? ' is-video' : '');
      orb.style.left = `${pos.x}%`;
      orb.style.top = `${pos.y}%`;
      orb.style.animationDelay = `${i * 0.25}s`;
      orb.setAttribute('aria-label', 'แตะเพื่อจุดพลุปลดล็อกความทรงจำ');

      orb.innerHTML = `
        <span class="sky-orb-halo" aria-hidden="true"></span>
        <span class="sky-orb-core" aria-hidden="true">${isVideoHint ? '▶' : '✦'}</span>
      `;

      orb.addEventListener('click', (e) => {
        e.stopPropagation();
        handleOrbTap(orb, e);
      });

      orbField.appendChild(orb);
    }
  }

  function handleOrbTap(orbEl, event) {
    if (gamePhase !== 'playing' || nextUnlockIndex >= allItems.length) return;

    const rect = orbEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    // Launch a celebratory firework right at the tapped orb!
    if (fw) {
      const style = nextUnlockIndex === allItems.length - 1 ? 'heart' : undefined;
      fw.launchAt(cx, cy, style);
    }

    const item = allItems[nextUnlockIndex];
    nextUnlockIndex++;
    unlockedCount++;
    buildHudDots();
    clearOrbs();

    // Small delay so she sees the firework burst right before the memory blooms!
    setTimeout(() => {
      openUnlockModal(item, unlockedCount);
    }, 340);
  }

  function openUnlockModal(item, num) {
    unlockBadge.textContent =
      item.type === 'video'
        ? `คลิปความทรงจำที่ ${num} / ${allItems.length}`
        : `ความทรงจำที่ ${num} / ${allItems.length}`;

    unlockMediaBox.innerHTML = '';
    if (item.type === 'video') {
      const video = document.createElement('video');
      video.src = item.src;
      video.poster = item.poster || '';
      video.controls = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.preload = 'metadata';
      unlockMediaBox.appendChild(video);
      video.play().catch(() => {});
    } else {
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = `ความทรงจำที่ ${num}`;
      unlockMediaBox.appendChild(img);
    }

    const isLast = num >= allItems.length;
    btnCollectText.textContent = isLast
      ? (content.game && content.game.collectLastButton) || 'เก็บดวงสุดท้าย!'
      : (content.game && content.game.collectButton) || 'เก็บเข้าความทรงจำ';

    unlockModal.hidden = false;
  }

  function closeUnlockModal() {
    const vid = unlockMediaBox.querySelector('video');
    if (vid) {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    }
    unlockMediaBox.innerHTML = '';
    unlockModal.hidden = true;

    if (unlockedCount >= allItems.length) {
      enterReadyPhase();
    } else {
      spawnOrbs();
    }
  }

  function startMiniGame() {
    gamePhase = 'playing';
    unlockedCount = 0;
    nextUnlockIndex = 0;

    readyCard.hidden = true;
    celebrationPopup.hidden = true;
    memoriesSection.hidden = true;
    gameHud.hidden = false;
    gameFooter.hidden = false;
    body.classList.add('is-locked');

    window.scrollTo({ top: 0, behavior: 'instant' });
    buildHudDots();
    spawnOrbs();
  }

  function enterReadyPhase() {
    gamePhase = 'ready';
    clearOrbs();
    gameHud.hidden = true;
    gameFooter.hidden = true;
    readyCard.hidden = false;
    if (fw) fw.launchVolley(3);
  }

  function triggerCelebrationFinale() {
    gamePhase = 'celebrating';
    clearOrbs();
    gameHud.hidden = true;
    gameFooter.hidden = true;
    readyCard.hidden = true;

    // Launch grand finale fireworks first!
    if (fw) fw.launchFinale();

    // Pop the New Year message up right as the fireworks burst!
    setTimeout(() => {
      celebrationPopup.hidden = false;
      memoriesSection.hidden = false;
      body.classList.remove('is-locked');
    }, 320);
  }

  // ---------- Gallery & Touch Lightbox ----------
  function updateCounts() {
    const imgCount = allItems.filter((i) => i.type === 'image').length;
    const vidCount = allItems.filter((i) => i.type === 'video').length;
    setText('count-all', String(allItems.length));
    setText('count-image', String(imgCount));
    setText('count-video', String(vidCount));
  }

  function renderGallery() {
    filteredItems = allItems.filter((item) => {
      if (currentFilter === 'all') return true;
      return item.type === currentFilter;
    });

    galleryGrid.innerHTML = '';

    filteredItems.forEach((item, index) => {
      const card = document.createElement('article');
      card.className = 'media-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', item.type === 'video' ? `เล่นวิดีโอที่ ${index + 1}` : `ดูรูปภาพที่ ${index + 1}`);

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'media-thumb-wrap';
      if (item.width && item.height) {
        thumbWrap.style.aspectRatio = `${item.width} / ${item.height}`;
      }

      const img = document.createElement('img');
      img.className = 'media-thumb';
      img.src = item.type === 'video' ? item.poster : item.src;
      img.alt = `ความทรงจำของเรา ${index + 1}`;
      img.loading = 'lazy';
      img.decoding = 'async';
      thumbWrap.appendChild(img);

      if (item.type === 'video') {
        const badge = document.createElement('span');
        badge.className = 'video-badge';
        badge.textContent = formatDuration(item.duration);
        thumbWrap.appendChild(badge);

        const playOverlay = document.createElement('div');
        playOverlay.className = 'video-play-center';
        playOverlay.innerHTML = `
          <div class="video-play-circle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="8 5 19 12 8 19 8 5"/>
            </svg>
          </div>
        `;
        thumbWrap.appendChild(playOverlay);
      }

      card.appendChild(thumbWrap);
      card.addEventListener('click', () => openLightbox(index));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(index);
        }
      });

      galleryGrid.appendChild(card);
    });
  }

  function renderLightboxItem() {
    if (currentIndex < 0 || currentIndex >= filteredItems.length) return;
    const item = filteredItems[currentIndex];

    const prevVideo = lightboxMediaWrap.querySelector('video');
    if (prevVideo) {
      prevVideo.pause();
      prevVideo.removeAttribute('src');
      prevVideo.load();
    }

    lightboxMediaWrap.innerHTML = '';
    lightboxCounter.textContent = `${currentIndex + 1} / ${filteredItems.length}`;
    lightboxCaption.textContent = '';

    if (item.type === 'video') {
      const video = document.createElement('video');
      video.src = item.src;
      video.poster = item.poster || '';
      video.controls = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.preload = 'metadata';
      lightboxMediaWrap.appendChild(video);
      video.play().catch(() => {});
    } else {
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = `ความทรงจำของเรา ${currentIndex + 1}`;
      lightboxMediaWrap.appendChild(img);
    }
  }

  function openLightbox(index) {
    currentIndex = index;
    lightbox.hidden = false;
    body.classList.add('is-locked');
    renderLightboxItem();
  }

  function closeLightbox() {
    const prevVideo = lightboxMediaWrap.querySelector('video');
    if (prevVideo) {
      prevVideo.pause();
      prevVideo.removeAttribute('src');
      prevVideo.load();
    }
    lightboxMediaWrap.innerHTML = '';
    lightbox.hidden = true;
    if (gamePhase === 'celebrating') body.classList.remove('is-locked');
    currentIndex = -1;
  }

  function stepLightbox(delta) {
    if (filteredItems.length === 0) return;
    currentIndex = (currentIndex + delta + filteredItems.length) % filteredItems.length;
    renderLightboxItem();
  }

  // Touch swipe in Lightbox for iPhone & iPad
  let touchStartX = 0;
  let touchStartY = 0;
  lightboxStage.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  lightboxStage.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  // ---------- Event Wiring ----------
  btnOpenCard.addEventListener('click', () => {
    introCurtain.classList.add('is-hidden');
    topControls.classList.add('is-visible');
    topControls.setAttribute('aria-hidden', 'false');

    if (fw) {
      fw.setSoundEnabled(true);
      btnSound.setAttribute('aria-pressed', 'true');
      fw.launchVolley(3);
    }

    startMiniGame();
  });

  btnCollectMemory.addEventListener('click', closeUnlockModal);
  unlockBackdrop.addEventListener('click', closeUnlockModal);

  btnLaunchFinale.addEventListener('click', triggerCelebrationFinale);
  btnSkipGame.addEventListener('click', triggerCelebrationFinale);

  btnMoreFireworks.addEventListener('click', () => {
    if (fw) fw.launchFinale();
  });

  btnReplayGame.addEventListener('click', () => {
    startMiniGame();
  });

  btnSound.addEventListener('click', () => {
    if (!fw) return;
    const nextState = !fw.isSoundEnabled();
    fw.setSoundEnabled(nextState);
    btnSound.setAttribute('aria-pressed', String(nextState));
  });

  btnLaunchBurst.addEventListener('click', () => {
    if (fw) fw.launchVolley(3);
  });

  // Tap anywhere on empty sky during celebration to launch custom fireworks
  document.addEventListener('pointerdown', (e) => {
    if (!fw) return;
    if (gamePhase !== 'celebrating') return;
    if (!lightbox.hidden || !unlockModal.hidden) return;
    if (e.target.closest('button, a, .media-card, .filter-bar, .celebration-popup')) return;
    const targetY = Math.min(e.clientY, window.innerHeight * 0.65);
    fw.launchAt(e.clientX, targetY);
  });

  // Filter tabs
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter || 'all';
      document.querySelectorAll('.filter-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderGallery();
    });
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxBackdrop.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => stepLightbox(-1));
  lightboxNext.addEventListener('click', () => stepLightbox(1));

  document.addEventListener('keydown', (e) => {
    if (!lightbox.hidden) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    } else if (!unlockModal.hidden && e.key === 'Escape') {
      closeUnlockModal();
    }
  });

  // Init
  hydrateContent();

  fetch('./media/manifest.json')
    .then((res) => res.json())
    .then((items) => {
      allItems = Array.isArray(items) ? items : [];
      updateCounts();
      renderGallery();
    })
    .catch((err) => {
      console.error('Failed to load media manifest:', err);
    });
})();
