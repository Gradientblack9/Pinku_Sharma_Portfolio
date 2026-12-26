(() => {
  const header = document.querySelector('.site-header');
  const menu = document.querySelector('#menu');
  const links = [...document.querySelectorAll('nav a')];
  const sections = links.map(link => document.querySelector(link.hash));

  function setMenu(open) {
    header.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  menu.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('menu-open')) {
      setMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  window.matchMedia('(max-width: 880px), (max-aspect-ratio: 10/11)')
    .addEventListener('change', () => setMenu(false));

  let lastSection;
  function updateHeader() {
    header.classList.toggle('scrolled', scrollY > 36);
    const top = Math.min(180, innerHeight * .25);
    const section = sections.findLast(section => section.getBoundingClientRect().top <= top);
    if (lastSection === section) return;
    links.forEach((link, i) => {
      if (section && sections[i] === section) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    lastSection = section;
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader);

  // Never hide content while waiting for an observer or a script to load.
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px 30px' });
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));

  // Separate visualizers make each project window feel like a running app.
  const covers = document.querySelectorAll('.cover');
  for (const cover of covers) {
    const effect = document.createElement('span');
    effect.className = 'visualizer';
    effect.setAttribute('aria-hidden', 'true');
    cover.prepend(effect);
  }
  const wave = covers[1].firstChild;
  for (let i = 0; i < 49; i++) {
    const bar = document.createElement('i');
    bar.style.setProperty('--height', (14 + Math.abs(Math.sin(i * .45)) * 68) + '%');
    bar.style.animationDelay = (-i * .13) + 's';
    wave.append(bar);
  }
  const active = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('in-view', entry.isIntersecting);
  });
  document.querySelectorAll('.project, .location, .workbench, #contact').forEach(section => active.observe(section));

  // Each card is a regular repository link until the native dialog is available.
  const dialog = document.querySelector('#project-detail');
  const detail = document.querySelector('#detail-body');
  if (dialog.showModal) {
    for (const card of document.querySelectorAll('.project')) {
      const link = card.querySelector('a');
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        const title = document.createElement('h2');
        title.id = 'detail-title';
        title.textContent = link.textContent.trim();
        const body = card.querySelector('template').content.cloneNode(true);
        const actions = document.createElement('div');
        actions.className = 'detail-links';
        const repo = document.createElement('a');
        repo.href = link.href;
        repo.className = 'primary pill';
        repo.append('View source', link.querySelector('svg').cloneNode(true));
        actions.append(repo, ...body.querySelectorAll('a'));
        for (const action of actions.children) {
          action.target = '_blank';
          action.rel = 'noopener';
        }
        detail.replaceChildren(card.querySelector('img').cloneNode(true), title, body,
          card.querySelector('.tags').cloneNode(true), actions);
        dialog.showModal();
        dialog.scrollTop = 0;
      });
    }
    document.querySelector('#close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }

  const localTime = document.querySelector('#local-time');
  const clock = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata'
  });
  function updateTime() {
    localTime.textContent = clock.format(new Date());
    document.querySelector('#os-clock').textContent = localTime.textContent + ' IST';
  }
  updateTime();
  setInterval(updateTime, 15000);

  const copy = document.querySelector('#copy');
  const status = document.querySelector('#copy-status');
  let reset;
  copy.addEventListener('click', async () => {
    const email = document.querySelector('.email a');
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      status.textContent = 'Email copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      status.textContent = 'Email selected';
    }
    clearTimeout(reset);
    reset = setTimeout(() => { status.textContent = ''; }, 2600);
  });
})();
