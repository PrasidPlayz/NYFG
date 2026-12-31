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
  const progress = document.getElementById('progressBar');
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? window.scrollY / max * 100 : 0) + '%';
  }
  window.addEventListener('scroll', updateProgress, {passive:true}); updateProgress();
  document.getElementById('beginBtn').addEventListener('click', () => document.querySelector('.intro').scrollIntoView({behavior: reduced ? 'auto' : 'smooth'}));
  document.getElementById('replayBtn').addEventListener('click', () => window.scrollTo({top:0, behavior: reduced ? 'auto' : 'smooth'}));
})();