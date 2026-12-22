(() => {
  const root = document.documentElement;
  const hero = document.querySelector('#home');
  const sky = document.querySelector('.landscapes');
  const scenes = [...sky.children];
  const names = ['Solar eclipse', 'Ice giant', 'Emerald aurora'];
  const motion = document.querySelector('#motion');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.querySelector('#stars');
  const ctx = canvas.getContext('2d');
  let scene = 0;
  let accent = getComputedStyle(root).getPropertyValue('--accent').trim();
  let still = media.matches;
  let onScreen = false;
  let frame = 0;
  let time = 0;
  let jump = -1;
  let previous = 0;
  let width, height, stars, sparks;
  let dx = 0, dy = 0, x = 0, y = 0;

  function changeScene(direction) {
    scene = (scene + direction + scenes.length) % scenes.length;
    if (!still) jump = time;
    root.dataset.scene = scene;
    root.style.setProperty('--landscape', 'url("' + scenes[scene].src + '")');
    scenes.forEach((image, i) => image.classList.toggle('visible', i === scene));
    accent = getComputedStyle(root).getPropertyValue('--accent').trim();
    document.querySelector('#number').textContent = String(scene + 1).padStart(2, '0');
    document.querySelector('#scene-name').textContent =
      'Scene ' + (scene + 1) + ' of ' + scenes.length + ', ' + names[scene];
    if (still && ctx) paint();
  }
  document.querySelector('.next').addEventListener('click', () => changeScene(1));
  document.querySelector('.prev').addEventListener('click', () => changeScene(-1));
  document.querySelector('.scene-controls').addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') changeScene(-1);
    if (event.key === 'ArrowRight') changeScene(1);
  });
  let touch;
  hero.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  hero.addEventListener('touchend', event => {
    if (!touch) return;
    const end = event.changedTouches[0];
    const distance = end.clientX - touch.clientX;
    if (Math.abs(distance) > 64 && Math.abs(end.clientY - touch.clientY) < 40) {
      changeScene(distance < 0 ? 1 : -1);
    }
    touch = null;
  }, { passive: true });

  function setMotion(disabled) {
    still = disabled;
    root.toggleAttribute('data-still', still);
    root.toggleAttribute('data-moving', !still);
    motion.title = still ? 'Play animations' : 'Pause animations';
    motion.setAttribute('aria-label', motion.title);
    if (still) {
      hero.classList.add('entered');
      jump = -1;
      sky.style.transform = '';
      if (ctx) paint();
    }
    syncFrame();
  }
  motion.addEventListener('click', () => setMotion(!still));
  media.addEventListener('change', () => setMotion(media.matches));

  function resize() {
    const dpr = Math.min(1.5, devicePixelRatio);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.min(230, width / 6) }, () => ({
      x: Math.random() * width, y: Math.random() * height * .7,
      size: .5 + Math.random() * 1.5, phase: Math.random() * 6.28
    }));
    sparks = Array.from({ length: Math.min(85, width / 12) }, () => ({
      x: Math.random(), life: Math.random(), speed: .05 + Math.random() * .1,
      size: .65 + Math.random() * 1.8
    }));
    paint();
  }

  // Draw short star trails along the camera's direction of travel on a scene change.
  function starTrails(progress) {
    const cx = width * (width > height ? .73 : .55);
    const cy = height * .4;
    const length = .34 * Math.sin(progress * Math.PI);
    const travel = .25 + progress * progress * 2;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = length;
    ctx.beginPath();
    for (const star of stars) {
      const vx = star.x - cx;
      const vy = star.y - cy;
      const start = travel * star.size;
      ctx.moveTo(cx + vx * start, cy + vy * start);
      ctx.lineTo(cx + vx * (start + length), cy + vy * (start + length));
    }
    ctx.stroke();
  }

  function paint() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'white';
    for (const star of stars) {
      ctx.globalAlpha = .32 + .27 * Math.sin(star.phase + time * star.size);
      ctx.fillRect(star.x + x * star.size * 2, star.y + y * star.size, star.size, star.size);
    }
    // Rising embers slow down and fade as they reach the dark sky.
    ctx.fillStyle = accent;
    for (const spark of sparks) {
      const age = (spark.life + time * spark.speed) % 1;
      const sx = (.21 + .79 * spark.x) * width + 28 * Math.sin(time * .52 + spark.life * 32);
      const sy = (.98 - Math.sqrt(age) * (.14 + spark.life * .4)) * height;
      ctx.globalAlpha = .85 * Math.sin(age * Math.PI);
      ctx.fillRect(sx - x * 2, sy - y, spark.size, spark.size);
    }
    const meteor = (time + 4.5) % 8;
    if (meteor < 1) {
      const mx = width * .54 - meteor * width * .25;
      const my = height * .03 + meteor * height * .29;
      ctx.globalAlpha = Math.sin(meteor * Math.PI) * .7;
      const tail = ctx.createLinearGradient(mx, my, mx + width * .05, my - height * .058);
      tail.addColorStop(0, '#fff');
      tail.addColorStop(1, '#ffffff00');
      ctx.strokeStyle = tail;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + width * .05, my - height * .058);
      ctx.stroke();
    }
    if (time - jump < 1) starTrails(time - jump);
    ctx.globalAlpha = 1;
  }

  function render(now) {
    frame = requestAnimationFrame(render);
    if (now - previous < 1000 / 45) return;
    const delta = Math.min(60, now - previous);
    time += delta * .001;
    previous = now;
    x += (dx - x) * delta * .004;
    y += (dy - y) * delta * .004;
    const zoom = 1.018 + Math.sin(time * .33) * .008
      + .045 * Math.sin(Math.min(1, time - jump) * Math.PI);
    sky.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + zoom + ')';
    paint();
  }

  function syncFrame() {
    if (!still && onScreen && !document.hidden && ctx) {
      if (!frame) frame = requestAnimationFrame(render);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  if (ctx) {
    resize();
    new ResizeObserver(resize).observe(canvas);
    hero.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      dx = (event.clientX / width - .5) * 10;
      dy = (event.clientY / height - .5) * 7;
    });
    hero.addEventListener('pointerleave', () => { dx = dy = 0; });
  }
  setMotion(still);
  // The sticky header can still cover a sliver of the hero after anchor navigation.
  new IntersectionObserver(([entry]) => {
    onScreen = entry.intersectionRatio >= .15;
    hero.classList.toggle('offscreen', !onScreen);
    syncFrame();
  }, { threshold: .15 }).observe(hero);
  document.addEventListener('visibilitychange', syncFrame);
})();
