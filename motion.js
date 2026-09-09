(() => {
  'use strict';

  const init = () => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopPointer = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)');
    const motionToggle = document.querySelector('#motion-toggle');
    const motionLabel = motionToggle?.querySelector('.motion-label');
    const progress = document.querySelector('#scroll-progress');
    const nav = document.querySelector('nav');
    const glow = document.querySelector('#pointer-glow');
    const reveals = [...document.querySelectorAll('.reveal')];
    const storageKey = 'pinku-portfolio-motion-paused';
    let userPaused = false;
    let motionPaused = reducedMotion.matches;
    let scrollFrame = 0;
    let pointerFrame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let pointerInside = false;
    let hoveredCard = null;
    let hoveredMagnet = null;
    let activeSection = null;

    try {
      userPaused = window.localStorage.getItem(storageKey) === 'true';
    } catch {
      // The preference still works for this visit when storage is unavailable.
    }

    const listenToMedia = (media, handler) => {
      if (media.addEventListener) media.addEventListener('change', handler);
      else media.addListener(handler);
    };

    const navLinks = [...(nav?.querySelectorAll('a[href^="#"]') || [])];
    const sections = [];
    const sectionLinks = new Map();
    navLinks.forEach((link) => {
      let section;
      try {
        section = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      } catch {
        return;
      }
      if (!section) return;
      if (!sectionLinks.has(section)) {
        sections.push(section);
        sectionLinks.set(section, []);
      }
      sectionLinks.get(section).push(link);
    });
    sections.sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

    document.querySelectorAll('.hero-name-split .name-char').forEach((character, index) => {
      if (!character.style.getPropertyValue('--char-index')) {
        character.style.setProperty('--char-index', String(index));
      }
    });

    const counters = [...document.querySelectorAll('.stat-num[data-count]')].map((element) => ({
      element,
      target: Number(element.dataset.count),
      finalText: element.textContent,
      frame: 0,
      done: false,
    }));

    const finishCounter = (counter) => {
      cancelAnimationFrame(counter.frame);
      counter.frame = 0;
      counter.done = true;
      counter.element.textContent = counter.finalText;
    };

    const animateCounter = (counter) => {
      if (counter.done) return;
      if (motionPaused || document.hidden || counter.target === 2028 || !Number.isFinite(counter.target)) {
        finishCounter(counter);
        return;
      }
      counter.done = true;
      const started = performance.now();
      const duration = 900;
      const tick = (now) => {
        const elapsed = Math.min((now - started) / duration, 1);
        const eased = 1 - Math.pow(1 - elapsed, 3);
        counter.element.textContent = String(Math.round(counter.target * eased));
        if (elapsed < 1 && !motionPaused && !document.hidden) {
          counter.frame = requestAnimationFrame(tick);
        } else {
          finishCounter(counter);
        }
      };
      counter.frame = requestAnimationFrame(tick);
    };

    let revealObserver;
    let counterObserver;
    if ('IntersectionObserver' in window) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });
      reveals.forEach((element) => revealObserver.observe(element));

      const countersByElement = new Map(counters.map((counter) => [counter.element, counter]));
      counterObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(countersByElement.get(entry.target));
          counterObserver.unobserve(entry.target);
        });
      }, { threshold: 0.55 });
      counters.forEach((counter) => counterObserver.observe(counter.element));
    } else {
      reveals.forEach((element) => element.classList.add('visible'));
      counters.forEach(finishCounter);
    }

    const updateScroll = () => {
      scrollFrame = 0;
      const page = document.scrollingElement || root;
      const scrollTop = Math.max(0, window.scrollY);
      const available = page.scrollHeight - window.innerHeight;
      const ratio = available > 0 ? Math.min(1, scrollTop / available) : 0;
      if (progress) progress.style.transform = `scaleX(${ratio})`;
      if (nav) nav.classList.toggle('scrolled', scrollTop > 24);

      const readingLine = Math.max((nav?.getBoundingClientRect().bottom || 0) + 48, window.innerHeight * 0.28);
      let current = null;
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= readingLine) current = section;
      });
      if (available > 0 && scrollTop >= available - 3) current = sections.at(-1) || current;
      if (current === activeSection) return;
      activeSection = current;
      sectionLinks.forEach((links, section) => {
        links.forEach((link) => {
          const active = section === current;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    };

    const scheduleScroll = () => {
      if (!scrollFrame && !document.hidden) scrollFrame = requestAnimationFrame(updateScroll);
    };

    const resetCard = (card) => {
      if (!card) return;
      card.classList.remove('is-hovered');
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
      card.style.removeProperty('--spot-x');
      card.style.removeProperty('--spot-y');
    };

    const resetMagnet = (magnet) => {
      if (!magnet) return;
      magnet.style.removeProperty('--magnet-x');
      magnet.style.removeProperty('--magnet-y');
    };

    const clearPointer = () => {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      pointerInside = false;
      glow?.classList.remove('is-visible');
      resetCard(hoveredCard);
      resetMagnet(hoveredMagnet);
      hoveredCard = null;
      hoveredMagnet = null;
    };

    const pointerAllowed = () => desktopPointer.matches && !motionPaused && !document.hidden;
    const clamp = (number, minimum, maximum) => Math.min(maximum, Math.max(minimum, number));

    const updatePointer = () => {
      pointerFrame = 0;
      if (!pointerAllowed() || !pointerInside) return;
      if (glow) {
        glow.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
        glow.classList.add('is-visible');
      }
      if (hoveredCard) {
        const rect = hoveredCard.getBoundingClientRect();
        const x = clamp((pointerX - rect.left) / rect.width, 0, 1);
        const y = clamp((pointerY - rect.top) / rect.height, 0, 1);
        hoveredCard.style.setProperty('--tilt-x', `${((0.5 - y) * 4).toFixed(2)}deg`);
        hoveredCard.style.setProperty('--tilt-y', `${((x - 0.5) * 4).toFixed(2)}deg`);
        hoveredCard.style.setProperty('--spot-x', `${(x * 100).toFixed(1)}%`);
        hoveredCard.style.setProperty('--spot-y', `${(y * 100).toFixed(1)}%`);
        hoveredCard.classList.add('is-hovered');
      }
      if (hoveredMagnet) {
        const rect = hoveredMagnet.getBoundingClientRect();
        const x = clamp((pointerX - rect.left - rect.width / 2) * 0.08, -5, 5);
        const y = clamp((pointerY - rect.top - rect.height / 2) * 0.08, -5, 5);
        hoveredMagnet.style.setProperty('--magnet-x', `${x.toFixed(2)}px`);
        hoveredMagnet.style.setProperty('--magnet-y', `${y.toFixed(2)}px`);
      }
    };

    document.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || !pointerAllowed()) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerInside = true;
      const target = event.target instanceof Element ? event.target : null;
      const nextCard = target?.closest('.project-card') || null;
      const nextMagnet = target?.closest('.magnetic') || null;
      if (hoveredCard !== nextCard) {
        resetCard(hoveredCard);
        hoveredCard = nextCard;
      }
      if (hoveredMagnet !== nextMagnet) {
        resetMagnet(hoveredMagnet);
        hoveredMagnet = nextMagnet;
      }
      if (!pointerFrame) pointerFrame = requestAnimationFrame(updatePointer);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', clearPointer);
    window.addEventListener('blur', clearPointer);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') clearPointer();
    });

    const syncMotion = () => {
      motionPaused = userPaused || reducedMotion.matches;
      root.classList.toggle('motion-paused', motionPaused);
      if (motionToggle) {
        motionToggle.hidden = false;
        motionToggle.setAttribute('aria-pressed', String(motionPaused));
        motionToggle.disabled = reducedMotion.matches;
        motionToggle.title = reducedMotion.matches
          ? 'Motion is off to match your system preference'
          : motionPaused ? 'Turn on motion effects' : 'Pause motion effects';
      }
      if (motionLabel) motionLabel.textContent = motionPaused ? 'Motion off' : 'Motion on';
      if (motionPaused) {
        reveals.forEach((element) => element.classList.add('visible'));
        revealObserver?.disconnect();
        counters.forEach(finishCounter);
        counterObserver?.disconnect();
        clearPointer();
      }
    };

    motionToggle?.addEventListener('click', () => {
      userPaused = !userPaused;
      try {
        window.localStorage.setItem(storageKey, String(userPaused));
      } catch {
        // In-memory preference is enough for the current visit.
      }
      syncMotion();
    });
    listenToMedia(reducedMotion, syncMotion);
    listenToMedia(desktopPointer, clearPointer);
    window.addEventListener('scroll', () => {
      scheduleScroll();
      // Scrolling can move a card out from under a stationary pointer.
      if (hoveredCard || hoveredMagnet) clearPointer();
    }, { passive: true });
    window.addEventListener('resize', () => {
      clearPointer();
      scheduleScroll();
    }, { passive: true });
    window.addEventListener('load', scheduleScroll, { once: true });
    window.addEventListener('pageshow', scheduleScroll);
    document.fonts?.ready.then(scheduleScroll);
    document.addEventListener('visibilitychange', () => {
      root.classList.toggle('page-hidden', document.hidden);
      if (document.hidden) {
        cancelAnimationFrame(scrollFrame);
        scrollFrame = 0;
        clearPointer();
        counters.filter((counter) => counter.frame).forEach(finishCounter);
      } else {
        scheduleScroll();
      }
    });

    syncMotion();
    root.classList.toggle('page-hidden', document.hidden);
    root.classList.add('motion-ready');
    updateScroll();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
