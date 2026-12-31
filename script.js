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
        heading.style.setProperty('--heading-drift', drift.toFixed(1) + 'px');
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

  // YouTube background track. Playback begins only after a visitor gesture,
  // because browsers block audible autoplay before interaction.
  const MUSIC_VIDEO_ID = 'v7yYmRGQaRk';
  let musicPlaying = false;
  let musicFrame = null;
  const musicButton = document.getElementById('musicToggle');
  const musicMount = document.getElementById('musicPlayer');

  function setMusicState(playing) {
    musicPlaying = playing;
    musicButton.textContent = playing ? '♫ Music on' : '♫ Tap for music';
    musicButton.setAttribute('aria-label', playing ? 'Turn background music off' : 'Play background music');
    musicButton.setAttribute('aria-pressed', String(playing));
  }

  function startMusic() {
    if (musicPlaying) return;
    if (!musicFrame) {
      musicFrame = document.createElement('iframe');
      musicFrame.title = 'NYFG background music';
      musicFrame.width = '200';
      musicFrame.height = '200';
      musicFrame.allow = 'autoplay; encrypted-media; picture-in-picture';
      musicFrame.referrerPolicy = 'strict-origin-when-cross-origin';
      musicFrame.loading = 'eager';
      musicFrame.src = 'https://www.youtube.com/embed/' + MUSIC_VIDEO_ID +
        '?autoplay=1&mute=0&loop=1&playlist=' + MUSIC_VIDEO_ID +
        '&controls=0&playsinline=1&rel=0&modestbranding=1';
      musicMount.appendChild(musicFrame);
    }
    setMusicState(true);
  }

  function stopMusic() {
    if (musicFrame) {
      musicFrame.src = 'about:blank';
      musicFrame.remove();
      musicFrame = null;
    }
    setMusicState(false);
  }

  musicButton.addEventListener('click', () => {
    if (musicPlaying) stopMusic();
    else startMusic();
  });

  let firstMusicGestureHandled = false;
  const firstGesture = (event) => {
    if (firstMusicGestureHandled) return;
    if (event.target && event.target.closest && event.target.closest('.music-toggle')) return;
    firstMusicGestureHandled = true;
    startMusic();
    window.removeEventListener('pointerdown', firstGesture, true);
    window.removeEventListener('touchstart', firstGesture, true);
    window.removeEventListener('touchend', firstGesture, true);
    window.removeEventListener('wheel', firstGesture, true);
    window.removeEventListener('keydown', firstGesture, true);
    window.removeEventListener('scroll', firstGesture, true);
  };

  // A phone user's first action is usually the touch that begins a scroll.
  // Listen at capture phase so it runs before the browser starts scrolling.
  window.addEventListener('touchstart', firstGesture, {passive:true, capture:true});
  window.addEventListener('pointerdown', firstGesture, {passive:true, capture:true});
  // Desktop fallbacks. Wheel/scroll may not grant autoplay permission in every browser,
  // but they are harmless attempts; the visible music button remains available.
  window.addEventListener('wheel', firstGesture, {passive:true, capture:true});
  window.addEventListener('scroll', firstGesture, {passive:true, capture:true});
  window.addEventListener('touchend', firstGesture, {passive:true, capture:true});
  window.addEventListener('keydown', firstGesture, true);

})();
