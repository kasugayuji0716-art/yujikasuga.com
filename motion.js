/* Animated Content, Magnet and Tilted Card from React Bits (David Haz).
   Adapted to the portfolio's static pages. See assets/vendor/react-bits-license.txt. */
(() => {
  const gsap = window.gsap;
  if (!gsap || !window.IntersectionObserver) return;
  const all = (selector, node = document) => Array.from(node.querySelectorAll(selector));
  const one = (selector, node = document) => node.querySelector(selector);

  // MatchMedia restores styles and listeners when motion preferences change.
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', context => {
    const events = new AbortController();
    const listen = (node, type, fn) => node.addEventListener(type, fn, {signal: events.signal});
    const animations = new Map();
    const compact = matchMedia('(max-width: 760px)');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        animations.get(entry.target)?.play();
      }
    }, { rootMargin: '0px 0px -3% 0px' });

    // Construct timelines only after GSAP loads. With JS disabled all content remains visible.
    function onView(node) {
      const timeline = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: .58 } });
      animations.set(node, timeline);
      observer.observe(node);
      return timeline;
    }
    function reveal(node, targets, stagger = .055) {
      if (!targets.length) return;
      onView(node).timeScale(compact.matches ? 2 : 1).fromTo(targets, { y: 15, opacity: 0, scale: .99 }, {
        y: 0, scale: 1, opacity: 1, stagger: { each: stagger, from: 'start' },
        clearProps: 'transform,opacity'
      });
    }
    const hero = one('.ambition');
    if (hero) reveal(hero, [...hero.children], .075);
    for (const node of all('.skills, .engineering-section')) {
      reveal(node, all(':scope > h2, :scope > p', node));
    }
    const rail = one('.skill-list');
    if (rail) {
      onView(rail).from(all('.skill', rail), {
        y: 16, opacity: 0, scale: .86, stagger: .045, ease: 'back.out(1.5)', clearProps: 'opacity,transform'
      });
    }
    for (const article of all('[data-reveal]')) {
      reveal(article, [...article.children], .06);
    }
    for (const el of all('.bio > div, .record > img, .record h2, .record p, .film, .digest a, .snapshots, .spectra, .experiment, .contact-actions, .work-contact')) {
      reveal(el,[el]);
    }

    function consoleRun(frame) {
      const tl = onView(frame);
      tl.from(one('.console-ui', frame), { y: 14, opacity: .2, scale: .95 });
      const wires = all('.run-wire span', frame);
      all('.run-node', frame).forEach((node, i) => {
        const at = .24 + i * .48;
        tl.from(node, { y: 5, opacity: .38, duration: .28 }, at)
          .from(one('b', node), {scale: 0, ease: 'back.out(2)', duration: .36}, at + .15);
        if (wires[i]) tl.from(wires[i], { scaleX: 0, duration: .28 }, at + .25);
      });
      tl.from(one('.console-status b', frame), { scaleX: 0, duration: .77, ease: 'power2.inOut' }, 1.48)
        .from(one('.console-status span', frame), {opacity: 0, duration: .25}, 2);
      const replay = one('.replay', frame.parentElement);
      replay.hidden = false;
      listen(replay, 'click', () => tl.restart());
    }
    const consoleFrame = one('.console-scene');
    if (consoleFrame) consoleRun(consoleFrame);

    function study(frame) {
      const tl = onView(frame);
      const layer = one('[data-layer]', frame);
      const floating = one('[data-float]', frame);
      tl.from(layer, { y: 18, opacity: .2, scale: .93, duration: .7 }, .1);
      if (frame.matches('.planner')) {
        tl.from(floating, {x: -17, scale: .8, opacity: 0}, .14)
          .from(all('.float-note span', frame), {opacity: 0, x: -6, stagger: .095}, .22)
          .from(all('.book-art g[data-pop]', frame), {y: -14, opacity: 0, ease: 'back.out(2)', stagger: .11}, .3);
      } else if (frame.matches('.checker')) {
        tl.from(floating, {x: 18, opacity: 0}, .23)
          .fromTo(one('.scan',frame), {xPercent: 0, opacity: .95}, {xPercent: 1140, duration: .82, ease: 'power1.inOut'}, .3)
          .from(all('.warning, .phone > i',frame), {opacity: 0, scale: .68, ease: 'back.out(1.8)'}, .92);
      } else if (frame.matches('.builder')) {
        tl.from(floating, {opacity: 0, y: 14}, .1)
          .from(one('.travel svg',frame), {clipPath: 'inset(0 100% 0 0)', duration: .77}, .31)
          .from(one('.travel strong',frame), {x: -9, opacity: 0}, .48)
          .from(all('.travel-list i',frame), {scaleY: 0, stagger: .08}, .62);
      } else if (frame.matches('.library')) {
        tl.from(all('.pieces > div',frame), {scale: .7, opacity: 0, stagger: .052}, .24)
          .from(floating, {xPercent: -143, scale: .5, opacity: 0, duration: .86, ease: 'power3.inOut'}, .51);
      } else if (frame.matches('.voice')) {
        tl.from(all('.voice-signal i',frame), {scaleY: .1, stagger: .018, ease:'back.out(2)'}, .22);
      }
    }
    for (const frame of all('article .scene')) study(frame);

    // The four sample steps describe fixed inputs. They only animate the illustration.
    for (const figure of all('.workflow')) {
      const frame = one('.scene', figure.parentElement);
      const selectors = frame.matches('.planner')
        ? ['.float-note','.book-art','.float-note span','.fair-poster strong']
        : ['.sky-ui','.invite b','.phone, .warning','.phone > i'];
      context.add('highlight'+figure.parentElement.id, index => {
        const timeline = animations.get(frame);
        if (timeline.progress() < 1) timeline.progress(1);
        gsap.fromTo(all(selectors[index], frame), {scale: .95}, {
          scale: 1, duration: .52, ease: 'back.out(3)', overwrite: 'auto'
        });
      });
      listen(figure, 'workflow-step', e => context['highlight'+figure.parentElement.id](e.detail));
    }
    // A keyboard or deep link can jump past the observer's threshold.
    listen(document, 'focusin', e => {
      for (const [wrapper, tl] of animations) {
        if (wrapper.contains(e.target) && tl.progress() < 1) tl.progress(1);
      }
    });
    return () => {
      observer.disconnect();
      events.abort();
      const replay = one('.replay');
      if (replay) replay.hidden = true;
    };
  });

  media.add('(hover:hover) and (pointer:fine) and (prefers-reduced-motion: no-preference)', () => {
    const events = new AbortController();
    // A fixed hit area prevents pointer drift as the items move.
    for (const host of all('.skill, .scene')) {
      const logo = one('[data-mark]',host);
      const target = logo || one('[data-layer]',host);
      if (!target) continue;
      const [a,b] = logo ? ['x','y'] : ['rotationY','rotationX'];
      const options = { duration: .42, ease: 'power3.out' };
      const moveX = gsap.quickTo(target,a,options);
      const moveY = gsap.quickTo(target,b,options);
      if (!logo) gsap.set(target,{ transformPerspective: 880 });
      host.addEventListener('pointermove', e => {
        const rect = host.getBoundingClientRect();
        const dx = e.clientX - rect.left - rect.width/2;
        const dy = e.clientY - rect.top - rect.height/2;
        if (logo) {
          const divisor = Math.max(5,Math.hypot(dx,dy)/7);
          moveX(dx/divisor);
          moveY(dy/divisor);
        } else {
          moveX(dx*10/rect.width);
          moveY(-dy*9/rect.height);
        }
      }, {signal: events.signal});
      host.addEventListener('pointerleave', () => { moveX(0); moveY(0); }, {signal: events.signal});
    }
    return () => events.abort();
  });
})();
