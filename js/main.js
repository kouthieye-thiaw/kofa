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

  // textes écrits par le script : ils suivent la langue de la page
  const en = doc.lang === 'en';
  const T = en ? {
    open: 'Open menu', close: 'Close menu', name: 'Please enter your name.',
    todo: 'to be defined', hello: 'Hello,', iam: 'My name is', need: 'I need', lang: 'Site language',
    bye: 'Best regards,', subject: 'Website project',
    play: 'Play', pause: 'Pause', again: 'Replay', sound: 'Watch with sound', mute: 'Mute', unmute: 'Unmute', of: 'of', watch: 'Play the film', stop: 'Pause the film',
  } : {
    open: 'Ouvrir le menu', close: 'Fermer le menu', name: 'Merci d’indiquer votre nom.',
    todo: 'à préciser', hello: 'Bonjour,', iam: 'Je m’appelle', need: 'Besoin', lang: 'Langue du site',
    bye: 'Bien cordialement,', subject: 'Projet de site web',
    play: 'Lecture', pause: 'Pause', again: 'Revoir', sound: 'Voir avec le son', mute: 'Couper le son', unmute: 'Remettre le son', of: 'sur', watch: 'Lire le film', stop: 'Mettre en pause',
  };

  // changement de langue : on revient au même endroit de la page
  const KEEP = 'kofa-position';
  let keep = null;
  try { keep = sessionStorage.getItem(KEEP); sessionStorage.removeItem(KEEP); } catch (err) { /* stockage bloqué */ }
  $$('.lang').forEach(a => a.addEventListener('click', () => {
    const max = doc.scrollHeight - window.innerHeight;
    try { sessionStorage.setItem(KEEP, String(max > 0 ? window.scrollY / max : 0)); } catch (err) { /* idem */ }
    $$('span', a).forEach(s => s.classList.toggle('on'));
  }));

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
    menuBtn.setAttribute('aria-label', T.open);
    sheet.inert = true;
    if (lenis) lenis.start();
  }
  function openMenu() {
    nav.classList.add('menu-open');
    nav.classList.remove('is-hidden');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', T.close);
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

  /* ---------- Hero: l'entrée est en CSS, le script n'allume que les points du catalogue ---------- */
  const hero = $('.hero');
  const heroField = $('.hero-field');
  hero.classList.add('is-live');

  /* ---------- Hero: scroll + pointer parallax ---------- */
  if (motion) {
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } })
      .fromTo('.hero-stage', { rotateX: 24, scale: 1, y: 0 }, { rotateX: 0, scale: 1.05, y: -20, ease: 'none' }, 0)
      .to('.hero-copy', { y: -90, ease: 'none' }, 0)
      .to('.hero-copy', { opacity: 0, ease: 'none', duration: 0.3 }, 0.2)
      .fromTo('.jus-bottle', { rotateX: -20 }, { rotateX: 0, ease: 'none' }, 0)
      .to('.l-phone', { y: -90, ease: 'none' }, 0)
      .to('.l-bottle', { y: -110, ease: 'none' }, 0)
      .to('.l-score', { y: -150, ease: 'none' }, 0)
      .to('.l-conv', { y: -70, ease: 'none' }, 0)
      .to('.l-palette', { y: -120, ease: 'none' }, 0)
      .to('.hero-blobs', { y: 140, ease: 'none' }, 0);
  }

  /* ---------- Hero: le site Esteval change de jus ; l'écran, le téléphone, la bouteille et la palette suivent ---------- */
  if (motion) {
    const piles = $$('.jus-pile', hero);
    const jus = ['bissap', 'mangue', 'tamarin', 'ditakh'];   // même ordre que les images de chaque pile
    let at = 0;
    let seen = true;
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }).observe($('.hero-stage'));
    const next = async () => {
      if (!seen || document.hidden) return;
      const to = (at + 1) % jus.length;
      const shown = piles.filter(p => p.offsetWidth);        // le téléphone est masqué sur petit écran
      const imgs = shown.map(p => p.children[to]);
      imgs.forEach(img => { if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); } });
      try { await Promise.all(imgs.map(img => img.decode())); } catch (err) { return; }   // réseau lent : on réessaie au tour suivant
      shown.forEach((p, i) => {
        [...p.children].forEach((img, k) => {
          img.classList.toggle('is-old', k === at);
          if (k !== to) img.classList.remove('is-on', 'is-in');
        });
        imgs[i].classList.add('is-on', 'is-in');
      });
      at = to;
      hero.dataset.jus = jus[at];
    };
    window.addEventListener('load', () => setInterval(next, 3800));
  }

  if (finePointer) {
    const depths = motion ? $$('.hero .depth').map(el => ({
      d: +el.dataset.depth,
      x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }),
    })) : [];
    // toute la maquette pivote un peu vers le pointeur : les pièces étant à des profondeurs différentes, le relief se voit
    const tiltX = motion && gsap.quickTo('.hero-tilt', 'rotateX', { duration: 1.2, ease: 'power3' });
    const tiltY = motion && gsap.quickTo('.hero-tilt', 'rotateY', { duration: 1.2, ease: 'power3' });
    heroField.addEventListener('pointermove', e => {
      const r = heroField.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      heroField.style.setProperty('--mx', `${px}px`);
      heroField.style.setProperty('--my', `${py}px`);
      const nx = px / r.width - 0.5;
      const ny = py / r.height - 0.5;
      depths.forEach(o => { o.x(-nx * o.d); o.y(-ny * o.d * 0.6); });
      if (motion) { tiltY(nx * 12); tiltX(-ny * 7); }
    });
    heroField.addEventListener('pointerleave', () => {
      depths.forEach(o => { o.x(0); o.y(0); });
      if (motion) { tiltY(0); tiltX(0); }
    });
  }

  /* ---------- Generic reveals ---------- */
  if (motion) {
    $$('[data-split]').forEach(el => {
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
      const link = e.target.closest('a, button, label');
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

  /* ---------- Affiches des films : chargées en approchant, pour laisser passer le haut de page d'abord ---------- */
  const posterIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.poster = e.target.dataset.poster;
    posterIO.unobserve(e.target);
  }), { rootMargin: '100% 0px' });
  $$('video[data-poster]').forEach(v => posterIO.observe(v));

  /* ---------- Réalisation : les deux films du site avancent ensemble, seulement quand on les voit ---------- */
  const client = $('.client');
  if (client) {
    const [big, small] = $$('.cl-stage video', client);
    const btn = $('.cl-play', client);
    let wanted = !reduce && !(navigator.connection && navigator.connection.saveData);   // faux dès que le visiteur met en pause
    const play = () => [big, small].forEach(v => v.play().catch(() => { /* refusé : l'affiche et le bouton restent */ }));
    const pause = () => [big, small].forEach(v => v.pause());
    const state = () => {
      client.classList.toggle('is-playing', !big.paused);
      $('span', btn).textContent = big.paused ? T.watch : T.stop;
    };
    big.controls = false;
    client.classList.add('is-ready');
    state();
    ['play', 'pause'].forEach(n => big.addEventListener(n, state));
    // L'un des deux démarre ou repart en retard (réseau lent) : l'autre revient à lui, dans ce qu'il a déjà chargé.
    // Chercher en avant dans un film pas encore chargé le bloquait sur sa première image.
    const lag = () => {                                  // retard du téléphone, en secondes, sans compter le passage de la boucle
      const d = big.currentTime - small.currentTime;
      const half = (big.duration || 21) / 2;
      return d > half ? d - 2 * half : d < -half ? d + 2 * half : d;
    };
    [[big, small], [small, big]].forEach(([v, other]) => v.addEventListener('playing', () => {
      if (Math.abs(lag()) > 0.3) other.currentTime = v.currentTime;
    }));
    big.addEventListener('timeupdate', () => {            // petit écart : le téléphone accélère ou ralentit à peine
      const d = lag();
      small.playbackRate = Math.abs(d) > 0.06 ? 1 + Math.max(-0.2, Math.min(0.2, d)) : 1;
    });
    btn.addEventListener('click', () => { wanted = big.paused; if (wanted) play(); else pause(); });
    new IntersectionObserver(es => {
      if (es[es.length - 1].isIntersecting) { if (wanted) play(); } else pause();
    }, { threshold: 0.2 }).observe($('.cl-stage', client));

    if (motion) {                                        // l'écran se redresse en arrivant, le téléphone le rattrape
      gsap.timeline({ scrollTrigger: { trigger: '.cl-stage', start: 'top bottom', end: 'top 20%', scrub: true } })
        .fromTo('.cl-stage', { rotateX: 18, scale: 0.92 }, { rotateX: 0, scale: 1, ease: 'none' }, 0)
        .fromTo('.cl-tel', { y: 140 }, { y: 0, ease: 'none' }, 0);
      gsap.from('.cl-cards li', {
        y: 70, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.07,
        scrollTrigger: { trigger: '.cl-cards', start: 'top 88%', once: true },
      });
    }
  }

  /* ---------- Film : part seul et muet quand on arrive dessus, s'arrête quand on le quitte ---------- */
  const film = $('.film');
  if (film) {
    const video = $('.film-video', film);
    const frame = $('.film-frame', film);
    const playBtn = $('.film-play', film);
    const seek = $('.film-seek', film);
    const time = $('.film-time', film);
    const soundBtn = $('.film-sound', film);
    const auto = !reduce && !(navigator.connection && navigator.connection.saveData);
    let started = false;                                 // la lecture a commencé au moins une fois
    let heard = false;                                   // le visiteur a demandé le son
    let away = false;                                    // en pause parce qu'il est sorti de l'écran
    const total = () => video.duration || 38;
    const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const isFull = () => document.fullscreenElement === video;

    const paint = () => {
      const t = video.currentTime;
      seek.value = t;
      seek.style.setProperty('--at', `${(t / total()) * 100}%`);
      seek.setAttribute('aria-valuetext', `${clock(t)} ${T.of} ${clock(total())}`);
      time.textContent = `${clock(t)} / ${clock(total())}`;
    };
    const state = () => {
      const on = !video.paused && !video.ended;
      film.classList.toggle('is-playing', on);
      film.classList.toggle('has-sound', heard && !video.muted);
      playBtn.setAttribute('aria-label', on ? T.pause : video.ended ? T.again : T.play);
      $('span', soundBtn).textContent = !heard ? T.sound : video.muted ? T.unmute : T.mute;
      frame.dataset.cursor = !heard ? (en ? 'Sound' : 'Son') : on ? T.pause : video.ended ? T.again : T.play;
      const label = $('.cursor.is-label .cursor-label');
      if (label && frame.matches(':hover')) label.textContent = frame.dataset.cursor;
    };
    const play = () => { away = false; return video.play().catch(() => { /* refusé par le navigateur : l'affiche et le bouton restent */ }); };
    const withSound = () => {                            // la musique est calée sur l'image : on reprend du début
      heard = true;
      video.muted = false;
      video.currentTime = 0;
      state();
      play();
    };
    const toggle = () => { if (video.paused || video.ended) play(); else { away = false; video.pause(); } };

    video.controls = false;
    video.muted = true;
    film.classList.add('is-ready');
    state();

    $('.film-start', film).addEventListener('click', e => { e.stopPropagation(); withSound(); playBtn.focus({ preventScroll: true }); });
    frame.addEventListener('click', () => { if (isFull()) return; if (heard) toggle(); else withSound(); });
    playBtn.addEventListener('click', toggle);
    soundBtn.addEventListener('click', () => { if (!heard) { withSound(); return; } video.muted = !video.muted; });
    seek.addEventListener('input', () => { video.currentTime = +seek.value; paint(); });
    $('.film-full', film).addEventListener('click', () => {
      if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();   // iPhone
    });
    document.addEventListener('fullscreenchange', () => { video.controls = isFull(); });

    video.addEventListener('playing', () => { started = true; film.classList.add('is-started'); });
    ['play', 'pause', 'ended', 'volumechange'].forEach(n => video.addEventListener(n, state));
    ['timeupdate', 'durationchange', 'seeked'].forEach(n => video.addEventListener(n, paint));

    if (auto) {
      const near = new IntersectionObserver(es => {      // rien n'est téléchargé avant d'approcher
        if (!es.some(e => e.isIntersecting)) return;
        near.disconnect();
        if (!started) video.preload = 'auto';
      }, { rootMargin: '60% 0px' });
      near.observe(film);
    }
    new IntersectionObserver(es => {
      const r = es[es.length - 1].intersectionRatio;
      if (isFull()) return;
      if (r >= 0.5 && (away || (auto && !started))) play();
      else if (r < 0.2 && !video.paused) { away = true; video.pause(); }
    }, { threshold: [0, 0.2, 0.5] }).observe($('.film-box', film));

    if (motion) {                                        // le cadre se redresse en arrivant, comme la maquette du haut
      gsap.fromTo(frame, { rotateX: 20, scale: 0.9 }, {
        rotateX: 0, scale: 1, ease: 'none',
        scrollTrigger: { trigger: film, start: 'top bottom', end: 'top 25%', scrub: true },
      });
    }
  }

  /* ---------- Relief : la page s'ouvre en couches au défilement ---------- */
  const relief = $('.relief');
  if (motion && relief) {
    const stage = $('.rl-stage', relief);
    const items = $$('.rl-item', relief);
    const layers = $$('.rl-layer', relief);
    relief.classList.add('is-scrolly');                  // sans script ou sans animation : vue éclatée fixe
    let current = -2;
    const show = n => {
      if (n === current) return;
      current = n;
      relief.classList.toggle('has-active', n >= 0);
      items.forEach((el, i) => el.classList.toggle('is-on', i === n));
      layers.forEach((el, i) => el.classList.toggle('is-on', i === n));
    };
    show(-1);
    new IntersectionObserver(es => es.forEach(e => relief.classList.toggle('is-near', e.isIntersecting))).observe(relief);
    gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: relief, start: 'top top', end: 'bottom bottom', scrub: 0.8,
        onUpdate: self => {
          const p = (self.progress - 0.2) / 0.64;         // 20 % : elle s'ouvre ; 84 % : elle se referme
          show(p < 0 || p >= 1 ? -1 : Math.floor(p * items.length));
        },
      },
    })
      .fromTo(stage, { '--k': 0 }, { '--k': 1, duration: 24 }, 2)
      .to(stage, { '--k': 0, duration: 16 }, 83)
      .to({}, { duration: 1 }, 99);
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
  const CONTACT_EMAIL = 'thiawkouthieye.kofa@gmail.com';
  const form = $('.brief');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = form.elements.nom;
      const note = $('.form-note', form);
      const fullName = name.value.trim();
      name.closest('.field').classList.toggle('invalid', !fullName);
      if (!fullName) {
        note.textContent = T.name;
        name.focus();
        return;
      }
      note.textContent = '';
      const needs = $$('input[name="besoin"]:checked', form).map(i => i.value).join(', ') || T.todo;
      const lang = (form.querySelector('input[name="langue"]:checked') || {}).value || T.todo;
      const company = form.elements.societe.value.trim();
      const body = [
        T.hello,
        '',
        `${T.iam} ${fullName}${company ? ` (${company})` : ''}.`,
        `${T.need}${en ? '' : ' '}: ${needs}`,
        `${T.lang}${en ? '' : ' '}: ${lang}`,
        '',
        form.elements.message.value.trim(),
        '',
        T.bye,
        fullName,
      ].join('\n');
      const subject = `${T.subject}${company ? ` — ${company}` : ''}`;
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
    window.addEventListener('load', () => {
      ScrollTrigger.refresh();
      if (keep === null) return;
      const y = parseFloat(keep) * (doc.scrollHeight - window.innerHeight);
      if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
    });
  }
})();
