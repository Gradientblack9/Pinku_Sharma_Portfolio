(() => {
  const $ = selector => document.querySelector(selector);
  const desktop = $('#desktop');
  const apps = $('.apps');
  const files = $('.files');
  const paint = $('.paint');
  const back = $('#app-back');
  const title = $('#desktop-title');
  const projects = [...document.querySelectorAll('.project')];
  const groups = [...document.querySelectorAll('.toolkit > div')];
  const certificates = $('.certs');
  const categories = [...document.querySelectorAll('.disk-list button')];

  // Pair the tools in each category with a concrete example from the portfolio.
  const examples = [
    [2, 'I used Python to rank company updates and turn them into a weekly report.'],
    [3, 'I built an interactive graph to help reviewers follow related incident reports.'],
    [0, 'I used libSQL to keep a record of decisions between agent runs.'],
    [1, 'Sarvam transcribes each question before the app searches for relevant passages.'],
    [2, 'I used GitHub to share the code, example reports and a video walkthrough.'],
    [3, 'I represented incident reports as a graph so a reviewer can trace hazards across sites.'],
    [null, 'In my Cisco Networking Academy course, I cleaned CSV data with pandas and plotted the results with Matplotlib.']
  ];
  function selectCategory(index) {
    categories.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
    $('.toolkit').hidden = index !== 0;
    $('.skill-demo').hidden = index === 0;
    $('#category').textContent = categories[index].textContent;
    if (!index) return;
    const tags = groups[index - 1].querySelector('dd').textContent.split(', ');
    $('#skill-items').replaceChildren(...tags.map(label => {
      const item = document.createElement('span');
      item.textContent = label;
      return item;
    }));
    const [project, note] = examples[index - 1];
    const card = project === null ? certificates.children[1] : projects[project];
    $('.example img').src = card.querySelector('img').src;
    $('#skill-note').textContent = note;
    $('#example-project').textContent = project === null ? 'View Cisco certificate ↗'
      : 'Explore ' + card.querySelector('h3').textContent.trim() + ' ↗';
    $('#example-project').onclick = () => card.querySelector('a').click();
  }
  categories.forEach((button, i) => button.addEventListener('click', () => selectCategory(i)));

  let lastApp;
  function showDesktop() {
    apps.hidden = false;
    back.hidden = files.hidden = paint.hidden = true;
    title.textContent = 'PinkuOS';
    lastApp?.focus();
  }
  function openApp(launcher) {
    lastApp = launcher;
    const app = launcher.dataset.app;
    title.textContent = launcher.textContent.trim();
    apps.hidden = true;
    back.hidden = false;
    files.hidden = app === 'paint';
    paint.hidden = !files.hidden;
    back.focus();
    files.replaceChildren();
    if (app === 'projects') {
      for (const card of projects) {
        const link = card.querySelector('a');
        const button = document.createElement('button');
        button.className = 'file';
        button.append(card.querySelector('img').cloneNode(), link.textContent.trim());
        button.addEventListener('click', () => link.click());
        files.append(button);
      }
      files.append($('.archive').cloneNode(true));
    } else if (app === 'about') {
      const bio = $('.bio').cloneNode(true);
      bio.querySelector('h2').remove();
      files.append(bio);
    } else if (app === 'certifications') {
      files.append(certificates.cloneNode(true), $('.training').cloneNode(true));
    } else if (app === 'skills') {
      files.append($('.toolkit').cloneNode(true));
      files.firstChild.hidden = false;
    }
    $('.desktop-body').scrollTop = 0;
  }

  document.querySelectorAll('.boot').forEach(button => {
    button.addEventListener('click', () => {
      lastApp = null;
      showDesktop();
      desktop.showModal();
    });
  });
  apps.querySelectorAll('button').forEach(button => button.addEventListener('click', () => openApp(button)));
  back.addEventListener('click', showDesktop);
  $('#shutdown').addEventListener('click', () => desktop.close());
  desktop.addEventListener('click', e => { if (e.target === desktop) desktop.close(); });
  desktop.addEventListener('cancel', e => {
    if (apps.hidden) {
      e.preventDefault();
      showDesktop();
    }
  });

  // A tiny paint program. Each undo entry stores one complete gesture at 40 × 24.
  const canvas = $('#drawing');
  const brush = canvas.getContext('2d');
  const palette = {
    Ink: '#192c34', Sky: '#73c9f9', Leaf: '#57a147', Lime: '#bcdb55', Sun: '#ffd247',
    Poppy: '#ef6851', Pink: '#ffabcc', Iris: '#a689d6', Paper: '#fffdf2'
  };
  let color = palette.Ink;
  const undo = $('#undo');
  const history = [];
  let cursor = { x: 0, y: 0 }, drawing = false;
  function fill() {
    brush.fillStyle = palette.Paper;
    brush.fillRect(0, 0, canvas.width, canvas.height);
  }
  fill();
  undo.disabled = true;
  function remember() {
    history.push(brush.getImageData(0, 0, canvas.width, canvas.height));
    if (history.length > 40) history.shift();
    undo.disabled = false;
  }
  Object.entries(palette).forEach(([name, hex]) => {
    const button = document.createElement('button');
    button.style.backgroundColor = hex;
    button.title = name;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', String(color === hex));
    button.addEventListener('click', () => {
      $('.palette [aria-pressed="true"]').setAttribute('aria-pressed', 'false');
      color = hex;
      button.setAttribute('aria-pressed', 'true');
    });
    $('.palette').append(button);
  });
  function plot(x, y) {
    brush.fillStyle = color;
    brush.fillRect(x, y, 1, 1);
  }
  function point(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(canvas.width - 1, Math.floor((e.clientX - rect.left) / rect.width * canvas.width))),
      y: Math.max(0, Math.min(canvas.height - 1, Math.floor((e.clientY - rect.top) / rect.height * canvas.height)))
    };
  }
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    remember();
    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    cursor = point(e);
    plot(cursor.x, cursor.y);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing || !e.isPrimary) return;
    const target = point(e);
    const dx = target.x - cursor.x, dy = target.y - cursor.y;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    for (let i = 1; i <= steps; i++) {
      plot(Math.round(cursor.x + dx * i / steps), Math.round(cursor.y + dy * i / steps));
    }
    cursor = target;
  });
  canvas.addEventListener('lostpointercapture', () => { drawing = false; });
  function showCursor() {
    const marker = $('.pen');
    marker.style.left = cursor.x * 100 / canvas.width + '%';
    marker.style.top = cursor.y * 100 / canvas.height + '%';
  }
  canvas.addEventListener('focus', showCursor);
  canvas.addEventListener('keydown', e => {
    const movement = { ArrowRight: [1,0], ArrowLeft: [-1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
    if (e.key === ' ' || e.key === 'Enter') {
      remember();
      plot(cursor.x, cursor.y);
    } else if (movement[e.key]) {
      const [dx, dy] = movement[e.key];
      cursor.x = (cursor.x + dx + canvas.width) % canvas.width;
      cursor.y = (cursor.y + dy + canvas.height) % canvas.height;
      showCursor();
    } else return;
    e.preventDefault();
  });
  undo.addEventListener('click', () => {
    if (history.length) brush.putImageData(history.pop(), 0, 0);
    undo.disabled = !history.length;
  });
  $('#clear').addEventListener('click', () => { remember(); fill(); });
  $('#save').addEventListener('click', () => {
    const output = document.createElement('canvas');
    output.width = 800;
    output.height = 480;
    const g = output.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(canvas, 0, 0, output.width, output.height);
    const save = document.createElement('a');
    save.href = output.toDataURL();
    save.download = 'pixel-paint.png';
    save.click();
  });
})();
