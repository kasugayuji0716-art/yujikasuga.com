'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tr = (ja, en) => document.documentElement.lang === 'ja' ? ja : en;
function read(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
function save(key, value) {
  try { sessionStorage.setItem(key, value); } catch {}
}

const language = $('.language');
document.addEventListener('click', event => {
  if (!language.contains(event.target)) language.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && language.open) {
    language.open = false;
    $('summary', language).focus();
  }
});

function arrowDirection(event) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return 0;
  if (event.target.closest('video, input, textarea, select, .stages, .language, [contenteditable]')) return 0;
  return event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
}

function initHome() {
  const gallery = $('.portfolio');
  const deck = $('.deck');
  const topics = $$('.topic', deck);
  const layer = $('.motion');
  const mobile = matchMedia('(max-width: 760px)');
  const names = topics.map(el => $('.title', el).textContent);
  const ids = topics.map(el => el.dataset.key);
  const wrap = n => (n + topics.length) % topics.length;
  const ease = 'cubic-bezier(.22,1,.36,1)';
  const spring = 'linear(0, .105 6%, .395 14%, .776 24%, .961 32%, 1.032 42%, 1.037 50%, 1.01 70%, 1)';
  const isCarousel = () => mobile.matches && gallery.dataset.view === 'cards';
  let center = Number(read('yk-card') ?? 2);
  if (!topics[center]) center = 2;
  document.body.classList.add('opening');
  setTimeout(() => {
    document.body.classList.remove('opening');
    document.documentElement.classList.remove('welcome');
  }, document.documentElement.classList.contains('welcome') ? 2910 : 915);

  function arrange() {
    topics.forEach((el, i) => {
      const slot = isCarousel() ? wrap(i - center + 2) - 2 : i - 2;
      el.dataset.place = slot;
      el.tabIndex = isCarousel() && slot !== 0 ? -1 : 0;
    });
  }

  function choose(i) {
    center = wrap(i);
    save('yk-card', center);
    arrange();
    $('#announcement').textContent = names[center];
  }

  mobile.addEventListener('change', arrange);
  $('.step.prev').onclick = () => choose(center - 1);
  $('.step.next').onclick = () => choose(center + 1);
  arrange();

  function setView(mode, animate = true) {
    if (gallery.dataset.view === mode) return;
    gallery.dataset.view = mode;
    save('yk-view', mode);
    for (const button of $$('[data-mode]')) button.setAttribute('aria-pressed', button.dataset.mode === mode);
    arrange();
    if (!animate || reduced.matches) return;
    topics.forEach((node, i) => {
      const list = mode === 'list';
      const start = list ? '0 14px' : (2 - i) * 40 + 'px 16px';
      node.animate([{opacity: 0, translate: start}, {opacity: 1, translate: '0 0'}],
        {duration: 430, delay: (list ? i : Math.abs(i-2)) * 50, easing: ease, fill: 'backwards'});
    });
  }
  if (read('yk-view') === 'list') setView('list', false);
  for (const button of $$('[data-mode]')) button.onclick = () => setView(button.dataset.mode);

  // A horizontal gesture follows the finger. Leave vertical gestures to the browser.
  let gesture;
  let dragged = false;
  deck.addEventListener('pointerdown', e => {
    dragged = false;
    if (isCarousel() && e.isPrimary && e.button === 0) {
      gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, start: e.timeStamp, distance: 0 };
    }
  });
  deck.addEventListener('pointermove', e => {
    if (e.pointerId !== gesture?.id) return;
    const dx = e.clientX - gesture.x;
    if (!dragged && Math.abs(dx) < 7) return;
    if (!dragged && Math.abs(dx) < Math.abs(e.clientY - gesture.y)) { gesture = null; return; }
    dragged = true;
    deck.setPointerCapture(e.pointerId);
    gesture.distance = dx;
    const limit = topics[center].offsetWidth * .97;
    deck.classList.add('dragging');
    deck.style.setProperty('--drag', Math.max(-limit, Math.min(limit, dx)) + 'px');
  });
  function release(e) {
    if (e.pointerId !== gesture?.id) return;
    const dx = gesture.distance;
    const speed = Math.abs(dx) / Math.max(1, e.timeStamp - gesture.start);
    deck.classList.remove('dragging');
    deck.style.removeProperty('--drag');
    if (e.type !== 'pointercancel' && (Math.abs(dx) > 48 || speed > .37)) choose(center - Math.sign(dx));
    gesture = null;
  }
  deck.addEventListener('pointerup', release);
  deck.addEventListener('pointercancel', release);

  // Restore the real links and the fan on Back, including bfcache restores.
  const effects = [];
  let navigation;
  function resetMotion() {
    clearTimeout(navigation);
    for (const effect of effects) effect.cancel();
    effects.length = 0;
    layer.replaceChildren();
  }
  window.addEventListener('pagehide', resetMotion);
  window.addEventListener('pageshow', resetMotion);
  function play(node, frames, duration, delay = 0, easing = ease) {
    effects.push(node.animate(frames, {duration, delay, easing, fill: 'both'}));
  }
  function point(node) {
    const box = node.getBoundingClientRect();
    return { x: box.left + box.width / 2 - innerWidth / 2, y: box.top + box.height / 2 - innerHeight / 2 };
  }
  function pose({x,y}, angle = 0, scale = 1) {
    return 'translate(' + x + 'px,' + y + 'px) rotate(' + angle + 'deg) scale(' + scale + ')';
  }
  const middle = () => ({x:0, y: mobile.matches ? -.055 * innerHeight : 0});
  function origin(node) {
    const matrix = new DOMMatrix(getComputedStyle(node).transform);
    return pose(point(node), Math.atan2(matrix.b, matrix.a) * 180 / Math.PI, Math.hypot(matrix.a, matrix.b));
  }
  function ghost(node, picked = false) {
    const copy = node.cloneNode(true);
    copy.removeAttribute('href');
    copy.removeAttribute('tabindex');
    copy.dataset.place = 0;
    if (picked) copy.classList.add('picked');
    layer.append(copy);
    return copy;
  }
  function fillLayer(index) {
    const wash = document.createElement('div');
    wash.className = 'wash ' + ids[index];
    layer.append(wash);
    play(wash, [{opacity: 0}, {opacity: 1}], 300, 700, 'linear');
  }
  // Gather the fan, raise the stack, then invert the selected card on its own color.
  function deal(index) {
    const picked = topics[index];
    const stack = point($('.topic[data-place="0"]', deck));
    layer.style.setProperty('--width', picked.offsetWidth + 'px');
    const centerPose = pose(middle());
    fillLayer(index);
    for (const card of topics) {
      if (getComputedStyle(card).visibility === 'hidden') continue;
      const front = card === picked;
      const copy = ghost(card, front);
      copy.style.zIndex = front ? 8 : getComputedStyle(card).zIndex;
      const start = origin(card);
      const peak = pose(stack);
      play(copy, [
        {transform:start, offset:0, easing:spring},
        {transform:peak, offset:360/760, easing:'cubic-bezier(.68,-.6,.32,1.6)'},
        {transform:centerPose, offset:1}
      ],760,0,'linear');
      if (!front) {
        play(copy,[{opacity:1},{opacity:0}],200,700);
        continue;
      }
      play(copy, [{backgroundColor:getComputedStyle(card).backgroundColor, boxShadow:getComputedStyle(card).boxShadow},
                  {backgroundColor:'#fdfdfc', boxShadow:'0 0 0 transparent'}], 300, 700, 'linear');
      play(copy, [{rotate:'0deg'}, {rotate:'15deg'}], 450, 950);
    }
    play(deck, [{opacity:0},{opacity:0}], 1100);
    for (const [selector,translate] of [['.logo','-25vw 0'],['.site-header nav','30vw 0'],['.intro','0 -65vh'],['.controls','0 24vh']]) {
      play($(selector), [{translate:'0 0'},{translate}],400,360,'cubic-bezier(.68,-.6,.32,1.6)');
    }
    navigation = setTimeout(() => location.assign(picked.href), 1190);
  }

  deck.addEventListener('click', event => {
    const link = event.target.closest('.topic');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    if (effects.length || (dragged && event.detail)) {
      event.preventDefault();
      dragged = false;
      return;
    }
    const index = topics.indexOf(link);
    if (isCarousel() && index !== center) {
      event.preventDefault();
      choose(index);
      return;
    }
    if (reduced.matches || gallery.dataset.view !== 'cards' || !link.animate) return;
    event.preventDefault();
    try {
      deal(index);
    } catch {
      resetMotion();
      location.assign(link.href);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') resetMotion();
    const delta = arrowDirection(event);
    if (!delta || effects.length) return;
    event.preventDefault();
    const focused = topics.indexOf(document.activeElement);
    choose((focused < 0 ? center : focused) + delta);
    topics[center].focus({preventScroll:isCarousel()});
  });
}

function initFigures(root) {
  for (const figure of root.querySelectorAll('.workflow')) {
    const stages = [...figure.querySelectorAll('.stages button')];
    const label = figure.querySelector('figcaption b');
    const note = figure.querySelector('figcaption span');
    function select(stage) {
      stages.forEach(other => other.setAttribute('aria-pressed', other === stage));
      label.textContent = String(stages.indexOf(stage) + 1).padStart(2, '0');
      note.textContent = stage.dataset.note;
      if (!reduced.matches) {
        note.animate([{ opacity: 0, translate: '0 4px' }, { opacity: 1, translate: '0 0' }], 220);
      }
    }
    stages.forEach((stage, index) => {
      stage.addEventListener('click', () => select(stage));
      stage.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const next = stages[(index + delta + stages.length) % stages.length];
        next.focus();
        select(next);
      });
    });
  }
  const model = root.querySelector('.experiment select');
  if (!model) return;
  function showRates() {
    const rates = model.value.split(',');
    root.querySelectorAll('.measures div').forEach((row, index) => {
      row.querySelector('i').style.setProperty('--rate', rates[index] + '%');
      row.querySelector('b').textContent = rates[index] + '%';
    });
  }
  model.addEventListener('change', showRates);
  window.addEventListener('pageshow', showRates);
}

function initFilm(figure) {
  const video = $('video', figure);
  const start = $('.start-film', figure);
  const jump = $('.jump', figure);
  const label = $('figcaption span', figure);
  const key = 'yk-resume:' + new URL(video.src).pathname;
  const position = Number(read(key));
  function remember() {
    if (!video.played.length && !video.ended) return;
    const inProgress = video.currentTime >= 5 && video.duration - video.currentTime > 3;
    save(key, inProgress ? Math.floor(video.currentTime) : 0);
  }
  video.addEventListener('pause', remember);
  window.addEventListener('pagehide', () => { remember(); video.pause(); });
  video.controls = false;
  video.addEventListener('play', () => {
    start.hidden = true;
    video.controls = true;
    video.focus({ preventScroll: true });
    if (!document.fullscreenElement) video.scrollIntoView({ block: 'nearest' });
  }, { once: true });
  function showError() {
    if ($('.film-error', figure)) return;
    start.hidden = true;
    video.controls = true;
    const link = document.createElement('a');
    link.className = 'film-error text-link';
    link.href = video.src;
    link.textContent = tr('再生できない場合は動画ファイルを開く', 'Open the video file if playback fails');
    figure.append(link);
  }
  video.addEventListener('error', showError);
  function playFrom(time) {
    video.currentTime = time;
    video.play().catch(error => {
      if (error.name !== 'AbortError') showError();
    });
  }
  start.addEventListener('click', () => playFrom(0));
  jump?.addEventListener('click', () => playFrom(Number(jump.dataset.seconds)));
  if (position) {
    const resume = document.createElement('button');
    resume.type = 'button';
    resume.className = 'resume';
    const seconds = String(position % 60).padStart(2, '0');
    const time = Math.floor(position / 60) + ':' + seconds;
    resume.textContent = tr(time + ' から再開', 'Resume at ' + time);
    resume.addEventListener('click', () => playFrom(position));
    label.replaceWith(resume);
    video.addEventListener('play', () => resume.replaceWith(label), { once: true });
  }
  for (const link of $$('.detail-body a[target="_blank"]')) {
    link.addEventListener('click', () => video.pause());
  }
}

function initContact(draft) {
  const copy = $('.copy');
  const label = copy.textContent;
  let timer;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.handle);
      copy.textContent = tr('コピーしました', 'Copied');
    } catch {
      copy.textContent = copy.dataset.handle;
      getSelection().selectAllChildren(copy);
    }
    clearTimeout(timer);
    timer = setTimeout(() => { copy.textContent = label; }, 1800);
  });
  const form = $('form', draft);
  const output = $('output', form);
  form.addEventListener('input', () => { output.textContent = ''; });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = [...new FormData(form).values()].map(v => v.trim()).filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      output.textContent = tr('文面をコピーしました。', 'Message copied.');
    } catch {
      output.textContent = text;
      getSelection().selectAllChildren(output);
    }
  });
  draft.hidden = false;
}

if ($('.portfolio')) {
  initHome();
} else {
  initFigures(document);
  if ($('.film')) initFilm($('.film'));
  if ($('.draft')) initContact($('.draft'));
  if ($('.paging')) {
    document.addEventListener('keydown', event => {
      const delta = arrowDirection(event);
      if (!delta || event.repeat) return;
      event.preventDefault();
      $(delta > 0 ? '.next-topic' : '.previous-topic').click();
    });
  }
}
