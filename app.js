/**
 * Happy New Year 2027 — Reference Flow:
 * 1. Countdown 3 -> 2 -> 1
 * 2. Night Fireworks + Cursive "Happy New Year 2027" + "เปิดคำอวยพร"
 * 3. 3x3 Tap-to-Swap Puzzle of Photo #16
 * 4. Completed White Polaroid Reveal
 * 5. Polaroid perches on Warm Cream Greeting Card + Typewriter Message for เมษา
 */
(function () {
  const content = window.HNY_CONTENT || {};
  const fw = window.FireworksEngine;

  const body = document.body;

  // Scenes
  const sceneCountdown = document.getElementById('scene-countdown');
  const countdownNum = document.getElementById('countdown-num');

  const sceneFireworks = document.getElementById('scene-fireworks');
  const btnOpenGreeting = document.getElementById('btn-open-greeting');

  const scenePuzzle = document.getElementById('scene-puzzle');
  const puzzleGrid = document.getElementById('puzzle-grid');
  const btnAutoSolve = document.getElementById('btn-auto-solve');

  const sceneReveal = document.getElementById('scene-reveal');
  const revealStack = document.getElementById('reveal-stack');
  const typedText = document.getElementById('typed-text');
  const typeCaret = document.getElementById('type-caret');
  const revealActions = document.getElementById('reveal-actions');
  const btnReplay = document.getElementById('btn-replay');

  // Puzzle state (3x3 = 9 tiles, indices 0..8)
  let tileOrder = [];
  let selectedPos = -1;
  let puzzleSolved = false;
  let solveHintTimer = null;
  let typingTimer = null;
  let currentScene = 'countdown';

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el && typeof val === 'string') el.textContent = val;
  }

  function hydrateContent() {
    setText('fw-title', content.fireworksTitle);
    setText('fw-year', content.year);
    setText('btn-open-greeting-text', content.openGreetingBtn);
    setText('puzzle-title', content.puzzleTitle);
    setText('puzzle-hint', content.puzzleHint);
    setText('card-header-text', content.cardHeader);
    setText('btn-replay', content.replayBtn);
    const img = document.getElementById('polaroid-img');
    if (img && content.photoSrc) img.src = content.photoSrc;
  }

  function showScene(targetSceneEl, sceneName) {
    currentScene = sceneName;
    [sceneCountdown, sceneFireworks, scenePuzzle, sceneReveal].forEach((sc) => {
      if (sc === targetSceneEl) {
        sc.hidden = false;
        requestAnimationFrame(() => sc.classList.add('is-active'));
      } else {
        sc.classList.remove('is-active');
        setTimeout(() => {
          if (!sc.classList.contains('is-active')) sc.hidden = true;
        }, 450);
      }
    });
  }

  // ---------- Scene 1: Countdown 3 -> 2 -> 1 ----------
  function runCountdown() {
    body.classList.add('is-countdown');
    if (fw) fw.setAutoLaunch(false);
    showScene(sceneCountdown, 'countdown');

    const nums = ['3', '2', '1'];
    let idx = 0;

    function tick() {
      if (idx >= nums.length) {
        startFireworksScene();
        return;
      }
      countdownNum.textContent = nums[idx];
      countdownNum.classList.remove('is-pop');
      void countdownNum.offsetWidth; // restart CSS animation
      countdownNum.classList.add('is-pop');
      idx++;
      setTimeout(tick, 950);
    }

    tick();
  }

  // ---------- Scene 2: Fireworks + Cursive Happy New Year 2027 ----------
  function startFireworksScene() {
    body.classList.remove('is-countdown');
    btnOpenGreeting.classList.remove('is-shown');
    showScene(sceneFireworks, 'fireworks');

    if (fw) {
      fw.setAutoLaunch(true);
      fw.launchVolley(5);
      setTimeout(() => {
        if (currentScene === 'fireworks') fw.launchVolley(3);
      }, 1500);
    }

    // Show "เปิดคำอวยพร" button after initial fireworks bloom
    setTimeout(() => {
      btnOpenGreeting.classList.add('is-shown');
    }, 1600);
  }

  // ---------- Scene 3: 3x3 Tap-to-Swap Puzzle ----------
  function createShuffledOrder() {
    // Start solved [0..8], then perform 5 clean random swaps so it's fun & quick (~5-8 taps)
    const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const swapPairs = [
      [0, 4],
      [1, 7],
      [2, 5],
      [3, 8],
      [6, 1],
    ];
    swapPairs.forEach(([a, b]) => {
      const tmp = arr[a];
      arr[a] = arr[b];
      arr[b] = tmp;
    });
    return arr;
  }

  function renderPuzzle() {
    puzzleGrid.innerHTML = '';
    const photoUrl = content.photoSrc || './media/mem-01.jpg';

    tileOrder.forEach((pieceId, pos) => {
      const origRow = Math.floor(pieceId / 3);
      const origCol = pieceId % 3;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'puzzle-tile' + (pos === selectedPos ? ' is-selected' : '');
      btn.style.backgroundImage = `url("${photoUrl}")`;
      btn.style.backgroundPosition = `${origCol * 50}% ${origRow * 50}%`;
      btn.setAttribute('aria-label', `ชิ้นส่วนภาพตำแหน่งที่ ${pos + 1}`);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleTileTap(pos);
      });

      puzzleGrid.appendChild(btn);
    });
  }

  function handleTileTap(pos) {
    if (puzzleSolved) return;

    if (selectedPos === -1) {
      selectedPos = pos;
      renderPuzzle();
      return;
    }

    if (selectedPos === pos) {
      selectedPos = -1;
      renderPuzzle();
      return;
    }

    // Swap selectedPos and pos
    const tmp = tileOrder[selectedPos];
    tileOrder[selectedPos] = tileOrder[pos];
    tileOrder[pos] = tmp;
    selectedPos = -1;
    renderPuzzle();

    // Check if solved
    if (tileOrder.every((val, i) => val === i)) {
      onPuzzleSolved();
    }
  }

  function onPuzzleSolved() {
    puzzleSolved = true;
    clearTimeout(solveHintTimer);
    btnAutoSolve.hidden = true;
    puzzleGrid.classList.add('is-solved');

    if (fw) fw.launchVolley(4);

    // Smoothly transition to Polaroid Reveal -> Cream Greeting Card
    setTimeout(() => {
      startPolaroidAndCardScene();
    }, 650);
  }

  function startPuzzleScene() {
    puzzleSolved = false;
    selectedPos = -1;
    tileOrder = createShuffledOrder();
    puzzleGrid.classList.remove('is-solved');
    btnAutoSolve.hidden = true;

    renderPuzzle();
    showScene(scenePuzzle, 'puzzle');

    // Reveal helper button after 10 seconds just in case
    clearTimeout(solveHintTimer);
    solveHintTimer = setTimeout(() => {
      if (!puzzleSolved && currentScene === 'puzzle') {
        btnAutoSolve.hidden = false;
      }
    }, 10000);
  }

  // ---------- Scene 4 & 5: Polaroid Reveal -> Cream Greeting Card with Typewriter ----------
  function startPolaroidAndCardScene() {
    clearTimeout(typingTimer);
    revealStack.classList.remove('show-card');
    revealActions.classList.remove('is-shown');
    typedText.textContent = '';
    typeCaret.classList.remove('is-done');

    showScene(sceneReveal, 'reveal');

    // Let Polaroid shine for ~1.5s, then dock on top of the cream greeting card and start typing!
    setTimeout(() => {
      if (currentScene !== 'reveal') return;
      revealStack.classList.add('show-card');
      if (fw) fw.launchFinale();

      setTimeout(() => {
        if (currentScene === 'reveal') {
          typeGreetingMessage(content.greetingMessage || '');
        }
      }, 650);
    }, 1550);
  }

  function typeGreetingMessage(fullText) {
    const chars = Array.from(fullText);
    let i = 0;
    typedText.textContent = '';
    typeCaret.classList.remove('is-done');

    function nextChar() {
      if (currentScene !== 'reveal') return;
      if (i >= chars.length) {
        typeCaret.classList.add('is-done');
        revealActions.classList.add('is-shown');
        if (fw) fw.launchVolley(3);
        return;
      }
      typedText.textContent += chars[i];
      i++;
      const ch = chars[i - 1];
      const delay = ch === ' ' ? 45 : 52;
      typingTimer = setTimeout(nextChar, delay);
    }

    nextChar();
  }

  function unlockSound() {
    if (fw) fw.setSoundEnabled(true);
  }

  // Try unlocking sound immediately and guarantee unlock on the very first touch/click (iOS/iPadOS Safari)
  unlockSound();
  ['touchstart', 'pointerdown', 'click'].forEach((evt) => {
    document.addEventListener(evt, unlockSound, { passive: true });
  });

  // ---------- Event Wiring ----------
  btnOpenGreeting.addEventListener('click', (e) => {
    e.stopPropagation();
    unlockSound();
    startPuzzleScene();
  });

  btnAutoSolve.addEventListener('click', (e) => {
    e.stopPropagation();
    unlockSound();
    tileOrder = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    selectedPos = -1;
    renderPuzzle();
    onPuzzleSolved();
  });

  btnReplay.addEventListener('click', (e) => {
    e.stopPropagation();
    unlockSound();
    clearTimeout(typingTimer);
    clearTimeout(solveHintTimer);
    runCountdown();
  });

  // Interactive hop + heart firework when tapping Monchhichi or Bunny!
  document.querySelectorAll('[data-buddy]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      unlockSound();
      el.classList.remove('is-hop');
      void el.offsetWidth;
      el.classList.add('is-hop');
      if (fw) {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = Math.max(80, rect.top - 90);
        fw.launchAt(cx, cy, 'heart');
      }
      setTimeout(() => el.classList.remove('is-hop'), 550);
    });
  });

  // Tap empty sky to launch extra fireworks
  document.addEventListener('pointerdown', (e) => {
    if (!fw) return;
    if (currentScene === 'countdown') return;
    if (e.target.closest('button, .puzzle-frame, .greeting-card, [data-buddy]')) return;
    const targetY = Math.min(e.clientY, window.innerHeight * 0.62);
    fw.launchAt(e.clientX, targetY);
  });

  // Start!
  hydrateContent();
  runCountdown();
})();
