(() => {
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  let width, height, stars = [], raf;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = width * dpr; canvas.height = height * dpr;
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({length: Math.min(110, Math.floor(width / 5))}, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: Math.random() * 1.25 + .25, a: Math.random() * .55 + .15,
      s: Math.random() * .006 + .002, p: Math.random() * Math.PI * 2
    }));
  }
  function draw(t = 0) {
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
      const alpha = reduced ? star.a : star.a * (.65 + .35 * Math.sin(t * star.s + star.p));
      ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,232,202,' + alpha + ')'; ctx.fill();
    }
    if (!reduced) raf = requestAnimationFrame(draw);
  }
  resize(); draw(); window.addEventListener('resize', () => { resize(); if (reduced) draw(); });
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold: .12, rootMargin: '0px 0px -35px 0px'});
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  // Scroll choreography: subtle depth, section focus and staggered keepsake motion.
  const cinematicSections = [...document.querySelectorAll('main > .section')];
  let scrollFrame = 0;
  function paintScrollScene() {
    scrollFrame = 0;
    if (reduced) return;
    const vh = window.innerHeight || 1;
    cinematicSections.forEach(section => {
      const rect = section.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const distance = Math.abs(center - vh / 2);
      const focus = Math.max(0, 1 - distance / (vh * .92));
      section.style.setProperty('--scroll-depth', focus.toFixed(3));
      section.classList.toggle('is-active', focus > .35);
      section.classList.toggle('is-passing', rect.bottom < vh * .55);
      const heading = section.querySelector('h1, h2');
      if (heading) {
        const drift = Math.max(-16, Math.min(16, (center - vh / 2) * -.025));
        heading.style.transform = 'translate3d(0,' + drift.toFixed(1) + 'px,0)';
      }
      if (section.classList.contains('memories')) {
        const cards = section.querySelectorAll('.polaroid');
        cards.forEach((card, index) => {
          const lift = focus * (index === 1 ? 13 : 7);
          card.style.setProperty('--memory-lift', lift.toFixed(1) + 'px');
        });
      }
    });
  }
  function requestScrollScene() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScrollScene);
  }
  window.addEventListener('scroll', requestScrollScene, {passive:true});
  window.addEventListener('resize', requestScrollScene, {passive:true});
  requestScrollScene();

  const progress = document.getElementById('progressBar');
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? window.scrollY / max * 100 : 0) + '%';
  }
  window.addEventListener('scroll', updateProgress, {passive:true}); updateProgress();
  document.getElementById('beginBtn').addEventListener('click', () => document.querySelector('.intro').scrollIntoView({behavior: reduced ? 'auto' : 'smooth'}));
  document.getElementById('replayBtn').addEventListener('click', () => window.scrollTo({top:0, behavior: reduced ? 'auto' : 'smooth'}));

  // Start a soft, original ambient music loop after the visitor's first interaction.
  let musicStarted = false;
  let startingMusic = false;
  let audioContext;
  let musicTimer;
  let musicButton;
  const melody = [
    [261.63, 329.63, 392.00, 523.25],
    [220.00, 261.63, 329.63, 440.00],
    [174.61, 220.00, 261.63, 349.23],
    [196.00, 246.94, 293.66, 392.00]
  ];
  let chordIndex = 0;

  function playSoftChord() {
    if (!audioContext || audioContext.state !== 'running') return;
    const now = audioContext.currentTime;
    const notes = melody[chordIndex++ % melody.length];
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const filter = audioContext.createBiquadFilter();
      oscillator.type = index === 0 ? 'sine' : 'triangle';
      oscillator.frequency.value = frequency;
      filter.type = 'lowpass';
      filter.frequency.value = 1500;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(index === 0 ? 0.075 : 0.038, now + 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 5.7);
    });
  }

  async function startMusic() {
    if (musicStarted || startingMusic) return musicStarted;
    startingMusic = true;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) throw new Error('Web Audio is not supported by this browser.');
      if (!audioContext) audioContext = new AudioCtx();
      await audioContext.resume();
      if (audioContext.state !== 'running') throw new Error('Audio could not be started.');
      musicStarted = true;
      playSoftChord();
      musicTimer = window.setInterval(playSoftChord, 5200);
      if (musicButton) {
        musicButton.textContent = '♫ Music on';
        musicButton.setAttribute('aria-label', 'Turn background music off');
        musicButton.setAttribute('aria-pressed', 'true');
      }
      return true;
    } catch (error) {
      console.warn('Background music could not start:', error);
      return false;
    } finally {
      startingMusic = false;
    }
  }

  function stopMusic() {
    if (!audioContext) return;
    window.clearInterval(musicTimer);
    musicTimer = null;
    audioContext.suspend();
    musicStarted = false;
    if (musicButton) {
      musicButton.textContent = '♫ Tap for music';
      musicButton.setAttribute('aria-label', 'Play background music');
      musicButton.setAttribute('aria-pressed', 'false');
    }
  }

  musicButton = document.getElementById('musicToggle');
  if (musicButton) musicButton.textContent = '♫ Tap for music';
  musicButton.addEventListener('click', async () => {
    if (musicStarted) stopMusic();
    else await startMusic();
  });

  const firstGesture = async (event) => {
    if (event.target && event.target.closest && event.target.closest('.music-toggle')) return;
    const started = await startMusic();
    if (started) {
      window.removeEventListener('pointerdown', firstGesture);
      window.removeEventListener('keydown', firstGesture);
      window.removeEventListener('touchend', firstGesture);
    }
  };
  window.addEventListener('pointerdown', firstGesture, {passive:true});
  window.addEventListener('touchend', firstGesture, {passive:true});
  window.addEventListener('keydown', firstGesture);

})();
