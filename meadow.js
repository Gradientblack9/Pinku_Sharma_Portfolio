// All coordinates below are on the low-resolution pixel grid of the scene.
(() => {
  const canvas = document.querySelector('#meadow');
  const ctx = canvas.getContext('2d');
  const pc = document.querySelector('#computer');
  const motion = document.querySelector('#motion');
  const monitor = new Image();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-aspect-ratio: 10/11), (max-width: 700px) and (orientation: portrait)');
  const { round, floor, sin, cos, max, min } = Math;
  let width, height, cx, cy, far, field, clouds, blades, flowers, pcLayer;
  let seed, tick = 0, frame = 0, previous = 0, expression = 0;
  let visible = false, paused = preference.matches;
  let pointerX = -200, pointerY = -200;
  const petals = [];
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const pick = list => list[floor(random() * list.length)];
  function layer(w, h) {
    const buffer = document.createElement('canvas');
    buffer.width = w;
    buffer.height = h;
    return buffer.getContext('2d');
  }
  function dot(g, color, x, y, w = 1, h = 1) {
    g.fillStyle = color;
    g.fillRect(round(x), round(y), w, h);
  }

  // Paint a bank of overlapping cumulus lobes with stair-stepped edges.
  function cloud(size, x, y, speed) {
    const w = round(size), h = round(w * .37);
    const g = layer(w, h);
    const puffs = [[.15,.83,.052], [.26,.79,.081], [.36,.56,.105], [.51,.53,.144],
      [.65,.7,.093], [.76,.74,.068], [.84,.86,.046]];
    for (const puff of puffs) puff[1] += (random() - .5) * .2;
    for (let i = 0; i < 26; i++) {
      const [u, v, r] = pick(puffs.slice(0, 7));
      const a = random() * Math.PI;
      puffs.push([u + cos(a) * r * .87, v - sin(a) * r * 2.2, random() * .036 + .018]);
    }
    function bank(dx, dy, color) {
      for (const [u, v, r] of puffs) {
        const radius = r * w;
        for (let j = -floor(radius); j <= radius; j++) {
          const rw = round(Math.sqrt(radius * radius - j * j));
          const yy = round(v * h + j + dy);
          if (yy < h - 2) dot(g, color, u * w - rw + dx, yy, rw * 2 + 1);
        }
      }
    }
    bank(0, 0, '#fffdf1');
    bank(round(w * .025), round(w * .085), '#e3f3f4');
    bank(round(w * .035), round(w * .14), '#c6e7f5');
    for (let i = 0; i < 12; i++) {
      dot(g, pick(['#dceff4', '#fffdf1']), random() * w * .85, h - random() * .14 * h, round(w * (.05 + random() * .18)));
    }
    return { sprite: g.canvas, x: x * width, y: y * height - h, speed };
  }

  function makeField() {
    field = layer(width, height);
    blades = [];
    flowers = [];
    const slope = x => portrait.matches ? 0 : max(0, 1 - x / (width * .55)) * 29;
    const ridge = x => round(far + slope(x) + 5 * sin(.013 * x + 2) - 10 * sin(.009 * x - 1.7));
    const meadow = x => round(far + slope(x) * .6 + 28 + sin(x * .013 + .75) * 11);
    for (let x = 0; x < width; x++) {
      const y = ridge(x);
      const edge = y + round(sin(x * .046) * 3 + random() * 1.6);
      dot(field, '#8dbfa4', x, edge - 7, 1, height);
      dot(field, '#acd384', x, y, 1, height);
      dot(field, '#82b677', x, y + 4 + sin(x * .04) * 4 + random() * 2, 1, height);
    }
    // Clusters of trees far away across the valley.
    for (let x = 0; x < width; x += 1 + floor(random() * 3)) {
      const y = ridge(x) + 11;
      const r = round(3 + (sin(x * .11) + 1) * 2 + random() * 4);
      const color = pick(['#58976c','#519574','#68a276']);
      for (let d = -r; d < r; d++) {
        const leafy = y - Math.sqrt(r * r - d * d) - random() * 3;
        dot(field, color, x + d, leafy, 1, 32);
        if (random() < .7) dot(field, '#87b66b', x + d, leafy, 1, 2);
      }
    }

    const colors = ['#cee574','#badc62','#a4d355','#8dc54c','#78b848','#60a543','#468d42','#317844','#256043'];
    for (let x = 0; x < width; x++) {
      const y = meadow(x);
      const rise = min(y - 4, ridge(x) + 13 + 9 * sin(x * .023));
      dot(field, '#badd65', x, rise, 1, height);
      dot(field, '#a6d05d', x, rise + 4 + random() * 3, 1, height);
      for (let j = y; j <= height; j++) {
        const depth = (j - y) / (height - y);
        const patch = .45 * sin(j * .18 + x * .025) + .37 * sin(x * .06 + j * .088);
        const shade = floor(1 + depth * 5 + patch + random() * 1.35);
        dot(field, colors[shade], x, j);
      }
    }

    // Small tufts and bands of light follow the slope of the hill.
    for (let i = 0; i < width * 28; i++) {
      const x = random() * width;
      const y = meadow(x) + random() * (height - meadow(x) + 14) - 6;
      const d = max(0, (y - meadow(x)) / (height - meadow(x)));
      const shade = floor(1.7 + d * 4.3 + sin(x * .16 + y * .11) + (random() - .5) * 3);
      const color = colors[min(8, max(0, shade))];
      const size = 1 + floor(d * d * random() * 10);
      for (let j = 0; j < size; j++) dot(field, color, x + j * .42, y - j, j < size * .6 ? 2 : 1);
    }
    // Rooted blades and flowers carry their own height, stiffness and shade.
    for (let i = 0; i < width * 5; i++) {
      const x = floor(random() * width);
      const y = floor(meadow(x) + random() * (height - meadow(x) + 12));
      const d = (y - meadow(x)) / (height - meadow(x));
      const length = round(2 + d * d * (4 + random() * 16));
      const shade = min(8, max(0, round(1.5 + d * 3.7 + (random() - .5) * 5)));
      blades.push({ x, y, length, color: colors[shade], lean: random() - .4 });
    }
    blades.sort((a, b) => a.y - b.y);
    for (let i = 0; i < width * .21; i++) {
      const x = floor(random() * width);
      const y = floor(meadow(x) + random() * (height - meadow(x)));
      if (x > cx + 2 && x < cx + 233 && y < cy + 218) continue;
      const tall = y > height - 42;
      flowers.push({ x, y, size: tall ? 2 : 1, stem: tall ? 12 + floor(random() * 11) : 4 + floor(random() * 6),
        color: pick(['#fffdf1','#fffdf1','#fffdf1','#ffce38','#ffcf34','#ff9667']) });
    }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const pixel = portrait.matches ? min(w / 260, h / 540) : min(h / 350, w / 518);
    width = canvas.width = round(w / pixel);
    height = canvas.height = round(h / pixel);
    ctx.imageSmoothingEnabled = false;
    cx = round((portrait.matches ? .5 : .71) * width - 124);
    cy = round(portrait.matches ? (height - 216) * .84 : height * .845 - 216);
    far = round(cy + 142);
    seed = 812;
    clouds = [
      cloud(134, -.135, .31, 1.3), cloud(105, .39, .235, .9),
      cloud(201, .782, .4, 1.55), cloud(160, .285, far / height - .055, 1.8),
      cloud(155, -.17, far / height - .007, .75), cloud(128, .85, far / height, .75)
    ];
    makeField();
    if (portrait.matches) clouds[1].x = width * .7;
    pc.style.left = (cx + 49) * 100 / width + '%';
    pc.style.top = (cy + 8) * 100 / height + '%';
    pc.style.width = 173 * 100 / width + '%';
    pc.style.height = 160 * 100 / height + '%';
    paint();
  }

  function face() {
    const dx = paused || pointerX < 0 ? 0 : round(max(-3, min(3, (pointerX - cx - 115) / 35)));
    const dy = paused || pointerX < 0 ? 0 : round(max(-2, min(2, (pointerY - cy - 72) / 35)));
    const mint = '#adffc4';
    const px = (x, y, w, h, color = mint) => dot(ctx, color, cx + x + dx, cy + y + dy, w, h);
    if (expression === 1 || (!paused && pointerX > cx + 66 && pointerX < cx + 165 &&
      pointerY > cy + 32 && pointerY < cy + 117)) {
      const heart = ['01100110','11111111','11111111','11111111','01111110','00111100','00011000'];
      heart.forEach((row, y) => [...row].forEach((v, x) => {
        if (v === '1') px(99 + x * 4, 61 + y * 4, 4, 4, '#ffa792');
      }));
      return;
    }
    if (expression === 2) {
      px(88, 65, 54, 3);
      for (const x of [92,119]) {
        px(x, 66, 20, 9); px(x + 3, 75, 14, 2);
        px(x + 4, 68, 3, 3, '#294b4b'); px(x + 2, 71, 3, 3, '#294b4b');
      }
    } else {
      const blink = tick % 4.7 > 4.53;
      px(101, blink ? 71 : 63, 5, blink ? 2 : 11);
      px(125, blink ? 72 : 64, 5, blink ? 2 : 11);
    }
    px(104, 81, 4, 5); px(107, 85, 4, 4); px(111, 88, 9, 3);
    px(120, 86, 4, 4); px(123, 82, 4, 5);
  }

  function butterfly(x, y, phase, paint) {
    x += 13 * sin(tick * .88 + phase);
    y += 6 * sin(tick * 1.42 + phase) + 1.5 * sin(tick * 4);
    const spread = round(2 + 1.5 * sin(tick * 11 + phase));
    dot(ctx, '#593e35', x, y, 1, 4);
    for (const s of [-1, 1]) {
      dot(ctx, '#81482a', x + s * 2, y - 2);
      const a = s === 1 ? 1 : -spread;
      dot(ctx, '#a7542a', x + a, y - 1, spread, 4);
      dot(ctx, paint, x + a, y - 2, spread, 4);
      dot(ctx, '#ffdf79', x + s, y + 2, 1, 2);
    }
  }

  function wildlife() {
    // A few birds ride a slow, staggered updraft across the sky.
    for (let i = 0; i < 3; i++) {
      const x = (width * (portrait.matches ? .26 : .49) + tick * 9) % (width + 85) - 20 + i * 13;
      const y = (portrait.matches ? cy - 8 : height * .15) + sin(tick + i) * 2 + (i === 1 ? -6 : i);
      const wing = round(sin(5 * tick + i * 1.4) * 2);
      dot(ctx, '#426074', x, y, 2);
      for (let j = 1; j <= 3; j++) {
        const flap = y + round(wing * j / 3);
        dot(ctx, '#426074', x - j, flap);
        dot(ctx, '#426074', x + j + 1, flap);
      }
    }
    for (let i = 0; i < 19; i++) {
      const x = (i * 83 + tick * (8 + i % 5)) % width;
      const y = far + (height - far) * .46 + sin(1.2 * i + tick * .76) * 34;
      dot(ctx, '#fffad2', x, y, i % 3 ? 1 : 2);
    }
  }

  // Click the lawn to scatter a small burst of petals.
  canvas.addEventListener('pointerdown', e => {
    if (paused) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * width / rect.width;
    const y = (e.clientY - rect.top) * height / rect.height;
    if (y < far) return;
    for (let i = 0; i < 14; i++) {
      petals.push({ x, y, start: tick, vx: random() * 70 - 33, vy: random() * 48 + 34,
        color: pick(['#fffce3', '#ffbf38', '#fff5ec', '#ff9761']) });
    }
    if (petals.length > 100) petals.splice(0, petals.length - 100);
  });

  function paint() {
    ctx.clearRect(0, 0, width, height);
    for (const cloud of clouds) {
      const span = width + cloud.sprite.width;
      const x = (cloud.x + tick * cloud.speed + cloud.sprite.width) % span - cloud.sprite.width;
      ctx.drawImage(cloud.sprite, round(x), round(cloud.y));
    }
    ctx.drawImage(field.canvas, 0, 0);
    wildlife();
    if (pcLayer) {
      ctx.drawImage(pcLayer, cx, cy);
      face();
    }
    for (const b of blades) {
      // Behind the case or keyboard, keep the foreground clear of the keys.
      if (b.x > cx + 3 && b.x < cx + 241 && b.y < cy + 211) {
        const u = b.x - cx;
        const edge = u < 135 ? 192 + u * .15 : u < 170 ? 210 - (u - 135) * .6 : u < 205 ? 202 : 174;
        if (b.y < cy + edge) continue;
      }
      let force = sin(b.x * .042 + b.y * .012 - tick * 2.3) * .21 + sin(b.x * .1 - tick * 3) * .08;
      const delta = b.x - pointerX;
      if (Math.abs(delta) < 27 && Math.abs(b.y - pointerY) < 35)
        force += Math.sign(delta) * (1 - Math.abs(delta) / 27) * .88;
      for (let j = 0; j < b.length; j++) {
        const bend = j * (b.lean * .68 + force * j / b.length);
        dot(ctx, b.color, b.x + bend, b.y - j, j < b.length * .48 ? 2 : 1);
      }
    }
    for (const f of flowers) {
      const s = f.size;
      const bend = sin(f.x * .042 - tick * 2.3) * s;
      for (let i = 0; i < f.stem; i++)
        dot(ctx, '#418340', f.x + i / f.stem * bend, f.y - i);
      const x = f.x + bend, y = f.y - f.stem;
      dot(ctx, f.color, x - s, y - s * 2, 2 * s, s * 4);
      dot(ctx, f.color, x - s * 2, y - s, 4 * s, s * 2);
      dot(ctx, '#f9a52b', x - 1, y - 1, s + 1, s + 1);
    }
    butterfly(cx + 11, cy + 49, 2.3, '#ff9950');
    butterfly(width * .245, far + 22, 3.8, '#fff3a5');
    for (let i = petals.length - 1; i >= 0; i--) {
      const petal = petals[i], t = tick - petal.start;
      if (t > 1) { petals.splice(i, 1); continue; }
      dot(ctx, petal.color, petal.x + t * petal.vx, petal.y - t * petal.vy + 72 * t * t, t < .7 ? 2 : 1, 2);
    }
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - previous < 50) return;
    tick += min(100, now - previous) / 1000;
    previous = now;
    paint();
  }
  function sync() {
    const active = visible && !paused && !document.hidden && !document.querySelector('dialog[open]');
    if (!active) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) frame = requestAnimationFrame(draw);
  }
  function setMotion(value) {
    paused = value;
    pointerX = pointerY = -200;
    document.documentElement.toggleAttribute('data-still', paused);
    motion.title = paused ? 'Play animation' : 'Pause animation';
    motion.setAttribute('aria-label', motion.title);
    sync();
    paint();
  }
  pc.addEventListener('click', () => {
    expression = (expression + 1) % 3;
    paint();
  });
  const home = document.querySelector('#home');
  home.addEventListener('pointermove', e => {
    if (paused) return;
    const bounds = canvas.getBoundingClientRect();
    pointerX = (e.clientX - bounds.left) * width / bounds.width;
    pointerY = (e.clientY - bounds.top) * height / bounds.height;
  });
  home.addEventListener('pointerleave', () => { pointerX = pointerY = -200; });
  motion.addEventListener('click', () => setMotion(!paused));
  preference.addEventListener('change', e => setMotion(e.matches));
  document.addEventListener('visibilitychange', sync);
  const dialogs = new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(dialog => dialogs.observe(dialog, { attributeFilter: ['open'] }));
  monitor.onload = () => {
    const layerPC = layer(248, 216);
    layerPC.drawImage(monitor, 0, 0);
    pcLayer = layerPC.canvas;
    paint();
  };
  monitor.src = 'assets/computer.svg';
  resize();
  setMotion(paused);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio > .12;
    sync();
  }, { threshold: .12 }).observe(canvas);
})();
