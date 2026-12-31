/**
 * Main Application Logic — Content Hydration, Masonry Gallery, Touch Lightbox & Fireworks Controls
 */
(function () {
  const content = window.HNY_CONTENT || {};
  const fw = window.FireworksEngine;

  let allItems = [];
  let filteredItems = [];
  let currentFilter = 'all';
  let currentIndex = -1;

  // Elements
  const body = document.body;
  const introCurtain = document.getElementById('intro-curtain');
  const btnOpenCard = document.getElementById('btn-open-card');
  const topControls = document.getElementById('top-controls');
  const btnSound = document.getElementById('btn-sound');
  const btnLaunchBurst = document.getElementById('btn-launch-burst');
  const btnFinale = document.getElementById('btn-finale');
  const galleryGrid = document.getElementById('gallery-grid');

  // Lightbox elements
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
    if (el && typeof value === 'string') {
      el.textContent = value;
    }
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
    if (content.hero) {
      setText('hero-eyebrow', content.hero.eyebrow);
      setText('hero-title', content.hero.title);
      setText('hero-subtitle', content.hero.subtitle);
      setText('hero-tap-hint', content.hero.tapHint);
      setText('hero-scroll-label', content.hero.scrollLabel);
    }
    if (content.gallery) {
      setText('gallery-eyebrow', content.gallery.eyebrow);
      setText('gallery-title', content.gallery.title);
      setText('gallery-subtitle', content.gallery.subtitle);
    }
    if (content.letter) {
      setText('letter-eyebrow', content.letter.eyebrow);
      setText('letter-title', content.letter.title);
      setText('letter-signature', content.letter.signature);
      setText('finale-btn-text', content.letter.finaleButton);

      const letterBody = document.getElementById('letter-body');
      if (letterBody && Array.isArray(content.letter.paragraphs)) {
        letterBody.innerHTML = '';
        content.letter.paragraphs.forEach((para) => {
          const p = document.createElement('p');
          p.textContent = para;
          letterBody.appendChild(p);
        });
      }
    }
  }

  function formatDuration(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  function getCaption(item) {
    if (!content.captions) return '';
    return content.captions[item.originalName] || content.captions[item.id] || '';
  }

  // Reveal observer for smooth fade-in on scroll
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px 40px 0px' }
  );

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
      img.alt = getCaption(item) || `ความทรงจำของเรา ${index + 1}`;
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

      const caption = getCaption(item);
      if (caption) {
        const capBar = document.createElement('p');
        capBar.className = 'media-caption-bar';
        capBar.textContent = caption;
        card.appendChild(capBar);
      }

      const openHandler = () => openLightbox(index);
      card.addEventListener('click', openHandler);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openHandler();
        }
      });

      galleryGrid.appendChild(card);
      revealObserver.observe(card);
    });
  }

  function updateCounts() {
    const imgCount = allItems.filter((i) => i.type === 'image').length;
    const vidCount = allItems.filter((i) => i.type === 'video').length;
    setText('count-all', String(allItems.length));
    setText('count-image', String(imgCount));
    setText('count-video', String(vidCount));
  }

  // Lightbox Logic
  function renderLightboxItem() {
    if (currentIndex < 0 || currentIndex >= filteredItems.length) return;
    const item = filteredItems[currentIndex];

    // Stop any previous video cleanly
    const prevVideo = lightboxMediaWrap.querySelector('video');
    if (prevVideo) {
      prevVideo.pause();
      prevVideo.removeAttribute('src');
      prevVideo.load();
    }

    lightboxMediaWrap.innerHTML = '';
    lightboxCounter.textContent = `${currentIndex + 1} / ${filteredItems.length}`;
    lightboxCaption.textContent = getCaption(item);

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

      // Attempt smooth playback since opened by user tap
      video.play().catch(() => {});
    } else {
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = getCaption(item) || `ความทรงจำของเรา ${currentIndex + 1}`;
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
    body.classList.remove('is-locked');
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

  // Wire UI Events
  btnOpenCard.addEventListener('click', () => {
    introCurtain.classList.add('is-hidden');
    body.classList.remove('is-locked');
    topControls.classList.add('is-visible');
    topControls.setAttribute('aria-hidden', 'false');

    if (fw) {
      fw.setSoundEnabled(true);
      btnSound.setAttribute('aria-pressed', 'true');
      fw.launchVolley(5);
    }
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

  btnFinale.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      if (fw) fw.launchFinale();
    }, 350);
  });

  // Tap anywhere on empty sky/hero to launch a firework right there
  document.addEventListener('pointerdown', (e) => {
    if (!fw) return;
    if (!introCurtain.classList.contains('is-hidden')) return;
    if (!lightbox.hidden) return;
    // Ignore clicks on buttons, links, cards, or inputs
    if (e.target.closest('button, a, .media-card, .filter-bar, .letter-card')) return;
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

  // Lightbox buttons & keyboard
  lightboxClose.addEventListener('click', closeLightbox);
  lightboxBackdrop.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => stepLightbox(-1));
  lightboxNext.addEventListener('click', () => stepLightbox(1));

  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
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
