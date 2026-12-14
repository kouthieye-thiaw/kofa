/* =========================================================
   KOFA — interactions & animations
   GSAP + ScrollTrigger + Lenis. Tout reste lisible si les
   librairies ne chargent pas ou si l'utilisateur réduit
   les animations.
   ========================================================= */
(() => {
  'use strict';

  const doc = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const motion = hasGSAP && !reduce;

  // the intro plays at the top of the page: start there on reload
  if (motion && !location.hash && 'scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  $$('.year').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Split words (keeps <br>, nbsp and .nosplit nodes) ---------- */
  function splitWords(el) {
    if (!el.dataset.splitDone) {
      const walk = node => {
        [...node.childNodes].forEach(child => {
          if (child.nodeType === 3) {
            const frag = document.createDocumentFragment();
            child.textContent.split(/([ \t\n\r]+)/).forEach(part => {
              if (!part) return;
              if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
              const w = document.createElement('span');
              const i = document.createElement('span');
              w.className = 'w';
              i.className = 'wi';
              i.textContent = part;
              w.appendChild(i);
              frag.appendChild(w);
            });
            child.replaceWith(frag);
          } else if (child.nodeType === 1 && child.tagName !== 'BR' && !child.classList.contains('nosplit')) {
            walk(child);
          }
        });
      };
      walk(el);
      el.dataset.splitDone = '1';
    }
    return $$('.wi, .nosplit', el);
  }
  const wordsOnly = el => splitWords(el).filter(n => n.classList.contains('wi'));

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({
      duration: 1.15,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Navigation ---------- */
  const nav = $('#nav');
  const menuBtn = $('.menu-btn');
  const sheet = $('#sheet');

  function closeMenu() {
    if (!nav.classList.contains('menu-open')) return;
    nav.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Ouvrir le menu');
    sheet.inert = true;
    if (lenis) lenis.start();
  }
  function openMenu() {
    nav.classList.add('menu-open');
    nav.classList.remove('is-hidden');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Fermer le menu');
    sheet.inert = false;
    if (lenis) lenis.stop();
  }
  menuBtn.addEventListener('click', () => (nav.classList.contains('menu-open') ? closeMenu() : openMenu()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', e => { if (nav.classList.contains('menu-open') && !nav.contains(e.target)) closeMenu(); });

  // anchor links
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = id === '#top' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    closeMenu();
    if (lenis) {
      lenis.scrollTo(target, { offset: target === 0 ? 0 : -16, duration: 1.6 });
    } else if (target === 0) {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    } else {
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }));

  // hover pill follows links, rests on the active section
  const navLinks = $$('.nav-links a');
  const navPill = $('.nav-hover');
  let navHovering = false;
  const movePill = a => {
    if (!a) { navPill.style.opacity = '0'; return; }
    navPill.style.width = `${a.offsetWidth}px`;
    navPill.style.transform = `translateX(${a.offsetLeft}px)`;
    navPill.style.opacity = '1';
  };
  navLinks.forEach(a => a.addEventListener('mouseenter', () => { navHovering = true; movePill(a); }));
  $('.nav-links').addEventListener('mouseleave', () => { navHovering = false; movePill($('.nav-links a.is-active')); });

  const sectionIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      const id = `#${en.target.id}`;
      if (en.isIntersecting) {
        navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === id));
      } else {
        const link = navLinks.find(a => a.getAttribute('href') === id);
        if (link) link.classList.remove('is-active');
      }
    });
    if (!navHovering) movePill($('.nav-links a.is-active'));
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(a => { const s = $(a.getAttribute('href')); if (s) sectionIO.observe(s); });

  /* ---------- Scroll state: nav hide/show, progress ---------- */
  const progress = $('.progress span');
  let lastY = window.scrollY;

  function onScroll() {
    const y = window.scrollY;
    const dy = y - lastY;
    if (!nav.classList.contains('menu-open')) {
      if (y > 160 && dy > 3) nav.classList.add('is-hidden');
      else if (dy < -3 || y <= 160) nav.classList.remove('is-hidden');
    }
    const max = doc.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Loader + hero intro ---------- */
  const hero = $('.hero');
  const heroTitle = $('.hero-title');
  const loader = $('.loader');

  function heroIntro() {
    if (!motion) { hero.classList.add('is-live'); return; }
    if (lenis) lenis.start();
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(wordsOnly(heroTitle), { yPercent: 0, duration: 1.4, stagger: 0.07 }, 0)
      .to('.title-pill', { scale: 1, duration: 1.4, ease: 'elastic.out(1, .55)' }, 0.4)
      .to('.hero-badge', { opacity: 1, y: 0, duration: 1 }, 0.1)
      .to(['.hero-sub', '.hero-ctas', '.hero-facts'], { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.35)
      .to('.l-browser', { opacity: 1, yPercent: 0, duration: 1.8 }, 0.45)
      .to('.l-phone', { opacity: 1, yPercent: 0, duration: 1.8 }, 0.6)
      .to(['.l-score', '.l-conv', '.l-palette'], { opacity: 1, yPercent: 0, scale: 1, duration: 1.4, stagger: 0.12 }, 0.85)
      .add(() => hero.classList.add('is-live'), 1);
  }

  if (motion) {
    // initial hidden state while the loader covers the page
    gsap.set(wordsOnly(heroTitle), { yPercent: 115 });
    gsap.set('.title-pill', { scale: 0 });
    gsap.set(['.hero-badge', '.hero-sub', '.hero-ctas', '.hero-facts'], { opacity: 0, y: 24 });
    gsap.set(['.l-browser', '.l-phone'], { opacity: 0, yPercent: 16 });
    gsap.set(['.l-score', '.l-conv', '.l-palette'], { opacity: 0, yPercent: 40, scale: 0.9 });
  }

  if (motion && loader) {
    loader.style.animation = 'none';
    if (lenis) lenis.stop();
    const count = $('.loader-count');
    const bar = $('.loader-bar i');
    const state = { v: 0 };
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.loader-word span', { yPercent: 110, duration: 1, stagger: 0.06 })
      .from('.loader-meta', { opacity: 0, y: 8, duration: 0.8 }, 0.2)
      .to(state, {
        v: 100, duration: 1.1, ease: 'power2.inOut',
        onUpdate() {
          count.textContent = Math.round(state.v);
          bar.style.transform = `scaleX(${state.v / 100})`;
        },
      }, 0.1)
      .to('.loader-word span', { yPercent: -110, duration: 0.7, stagger: 0.04, ease: 'expo.in' }, '+=0.05')
      .to('.loader-meta, .loader-bar', { opacity: 0, duration: 0.4 }, '<')
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '-=0.2')
      .add(heroIntro, '-=0.5')
      .set(loader, { display: 'none' });
  } else {
    if (loader) loader.remove();
    heroIntro();
  }

  /* ---------- Hero: scroll + pointer parallax ---------- */
  if (motion) {
    gsap.set('.hero-stage', { rotateX: 18 });
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } })
      .to('.hero-stage', { rotateX: 0, scale: 1.05, y: -20, ease: 'none' }, 0)
      .to('.hero-copy', { y: -90, opacity: 0, ease: 'none' }, 0)
      .to('.l-phone', { y: -90, ease: 'none' }, 0)
      .to('.l-score', { y: -150, ease: 'none' }, 0)
      .to('.l-conv', { y: -70, ease: 'none' }, 0)
      .to('.l-palette', { y: -120, ease: 'none' }, 0)
      .to('.hero-blobs', { y: 140, ease: 'none' }, 0);
  }

  const heroField = $('.hero-field');
  if (finePointer) {
    const depths = motion ? $$('.hero .depth').map(el => ({
      d: +el.dataset.depth,
      x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }),
    })) : [];
    heroField.addEventListener('pointermove', e => {
      const r = heroField.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      heroField.style.setProperty('--mx', `${px}px`);
      heroField.style.setProperty('--my', `${py}px`);
      const nx = px / r.width - 0.5;
      const ny = py / r.height - 0.5;
      depths.forEach(o => { o.x(-nx * o.d); o.y(-ny * o.d * 0.6); });
    });
    heroField.addEventListener('pointerleave', () => depths.forEach(o => { o.x(0); o.y(0); }));
  }

  /* ---------- Generic reveals ---------- */
  if (motion) {
    $$('[data-split]').forEach(el => {
      if (el === heroTitle) return;
      gsap.from(wordsOnly(el), {
        yPercent: 115, duration: 1.3, ease: 'expo.out', stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      });
    });

    $$('[data-reveal]').forEach(el => {
      gsap.from(el, {
        y: 32, opacity: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    });

    // statement: words light up with scroll
    const statement = $('[data-fill]');
    if (statement) {
      gsap.fromTo(splitWords(statement), { opacity: 0.13 }, {
        opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: statement, start: 'top 82%', end: 'bottom 45%', scrub: true },
      });
      gsap.from('.pill-img', {
        scale: 0.3, rotate: -14, ease: 'none',
        scrollTrigger: { trigger: statement, start: 'top 85%', end: 'center 55%', scrub: true },
      });
    }

    // bento cards
    $$('.bento .card').forEach((card, i) => {
      gsap.from(card, {
        y: 90, opacity: 0, duration: 1.3, ease: 'expo.out', delay: (i % 3) * 0.08,
        scrollTrigger: { trigger: card, start: 'top 92%', once: true },
      });
    });

    // contact field
    gsap.fromTo('.contact-field',
      { clipPath: 'inset(4% 5% 4% 5% round 56px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 32px)', ease: 'none',
        scrollTrigger: { trigger: '.contact', start: 'top 95%', end: 'top 30%', scrub: true } });

    // footer giant letters
    gsap.from('.footer-giant span', {
      yPercent: 90, opacity: 0, rotate: 8, stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: '.footer-giant', start: 'top bottom', end: 'bottom bottom', scrub: 1 },
    });
  }

  /* ---------- Visibility classes (CSS-driven visuals) ---------- */
  const onceIO = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in-view'); onceIO.unobserve(en.target); }
  }), { threshold: 0.3 });
  const liveIO = new IntersectionObserver(entries => entries.forEach(en => {
    en.target.classList.toggle('is-visible', en.isIntersecting);
  }), { threshold: 0 });
  $$('.card, .step').forEach(el => { onceIO.observe(el); liveIO.observe(el); });

  /* ---------- Card tilt + spotlight ---------- */
  $$('[data-tilt]').forEach(card => {
    const tilt = motion && finePointer;
    let rx, ry;
    if (tilt) {
      gsap.set(card, { transformPerspective: 1200 });
      rx = gsap.quickTo(card, 'rotateX', { duration: 0.7, ease: 'power3' });
      ry = gsap.quickTo(card, 'rotateY', { duration: 0.7, ease: 'power3' });
    }
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
      if (tilt) {
        const k = card.classList.contains('card-wide') ? 1.6 : 5;
        ry((px - 0.5) * k);
        rx(-(py - 0.5) * k);
      }
    });
    card.addEventListener('pointerleave', () => { if (tilt) { rx(0); ry(0); } });
  });

  /* ---------- Magnetic buttons ---------- */
  if (motion && finePointer) {
    $$('.magnetic').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.22);
        yTo((e.clientY - r.top - r.height / 2) * 0.32);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Custom cursor ---------- */
  if (finePointer && !reduce) {
    const cursor = $('.cursor');
    const label = $('.cursor-label');
    doc.classList.add('has-cursor');
    let mx = -100, my = -100, cx = -100, cy = -100;
    window.addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      cursor.classList.remove('is-out');
    }, { passive: true });
    document.addEventListener('mouseout', e => { if (!e.relatedTarget) cursor.classList.add('is-out'); });
    const follow = () => {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(follow);
    };
    follow();
    document.addEventListener('pointerover', e => {
      const lab = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, label, .lg, .tile');
      if (lab) {
        label.textContent = lab.dataset.cursor;
        cursor.className = 'cursor is-label';
      } else if (link) {
        cursor.className = 'cursor is-link';
      } else {
        cursor.className = 'cursor';
      }
    });
  }

  /* ---------- Process: stacked cards recede as the next one arrives ---------- */
  if (motion) {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px) and (min-height: 641px)', () => {
      const steps = $$('.step');
      steps.forEach((step, i) => {
        const next = steps[i + 1];
        if (!next) return;
        const st = { trigger: next, start: 'top bottom', end: `top ${96 + (i + 1) * 14}px`, scrub: true };
        gsap.to(step, { scale: 1 - (steps.length - i) * 0.03, ease: 'none', scrollTrigger: st });
        gsap.to($('.step-shade', step), { opacity: 0.14, ease: 'none', scrollTrigger: { ...st } });
      });
    });
  }

  /* ---------- Copy e-mail ---------- */
  $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const value = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
      btn.classList.add('copied');
      setTimeout(() => btn.classList.remove('copied'), 2200);
    } catch (err) {
      window.location.href = `mailto:${value}`;
    }
  }));

  /* ---------- Contact orbs follow pointer ---------- */
  const contactField = $('.contact-field');
  if (motion && finePointer && contactField) {
    const orbs = $$('.contact-orbs .orb').map((el, i) => ({
      k: i ? -30 : 40,
      x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }),
    }));
    contactField.addEventListener('pointermove', e => {
      const r = contactField.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      orbs.forEach(o => { o.x(nx * o.k); o.y(ny * o.k); });
    });
  }

  /* ---------- Brief form: opens the visitor's e-mail app ---------- */
  const CONTACT_EMAIL = 'thiawkouthieye@gmail.com';
  const form = $('.brief');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = form.elements.nom;
      const note = $('.form-note', form);
      const fullName = name.value.trim();
      name.closest('.field').classList.toggle('invalid', !fullName);
      if (!fullName) {
        note.textContent = 'Merci d\'indiquer votre nom.';
        name.focus();
        return;
      }
      note.textContent = '';
      const needs = $$('input[name="besoin"]:checked', form).map(i => i.value).join(', ') || 'à préciser';
      const lang = (form.querySelector('input[name="langue"]:checked') || {}).value || 'à préciser';
      const company = form.elements.societe.value.trim();
      const body = [
        'Bonjour,',
        '',
        `Je m'appelle ${fullName}${company ? ` (${company})` : ''}.`,
        `Besoin : ${needs}`,
        `Langue du site : ${lang}`,
        '',
        form.elements.message.value.trim(),
        '',
        'Bien cordialement,',
        fullName,
      ].join('\n');
      const subject = `Projet de site web${company ? ` — ${company}` : ''}`;
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      form.classList.add('sent');
      $('.brief-inner', form).inert = true;
      $('.brief-done', form).setAttribute('aria-hidden', 'false');
    });
    $$('.field input', form).forEach(f => f.addEventListener('input', () => f.closest('.field').classList.remove('invalid')));
  }

  /* ---------- Refresh after fonts settle ---------- */
  if (hasGSAP) {
    ScrollTrigger.sort();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
