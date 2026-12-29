'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const gallery = $('.portfolio');
const deck = $('.deck');
const topics = $$('.topic', deck);
const dialog = $('#detail');
const sheet = $('.sheet');
const shade = $('.shade');
const layer = $('.motion');
const mobile = matchMedia('(max-width: 760px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const title = document.title;
const names = topics.map(el => $('.title', el).textContent);
const ids = topics.map(el => el.hash.slice(1));
const wrap = n => (n + topics.length) % topics.length;
const ease = 'cubic-bezier(.22,1,.36,1)';
const spring = 'linear(0, .105 6%, .395 14%, .776 24%, .961 32%, 1.032 42%, 1.037 50%, 1.01 70%, 1)';
const isCarousel = () => mobile.matches && gallery.dataset.view === 'cards';
let center = 2;
let current = '';
let copyTimer;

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
  arrange();
  $('#announcement').textContent = names[center];
}

mobile.addEventListener('change', arrange);
$('.step.prev').onclick = () => choose(center - 1);
$('.step.next').onclick = () => choose(center + 1);
arrange();

function setView(mode) {
  if (gallery.dataset.view === mode) return;
  gallery.dataset.view = mode;
  for (const button of $$('[data-mode]')) button.setAttribute('aria-pressed', button.dataset.mode === mode);
  arrange();
  if (reduced.matches) return;
  topics.forEach((node, i) => {
    const list = mode === 'list';
    const start = list ? '0 14px' : (2 - i) * 40 + 'px 16px';
    node.animate([{opacity: 0, translate: start}, {opacity: 1, translate: '0 0'}],
      {duration: 430, delay: (list ? i : Math.abs(i-2)) * 50, easing: ease, fill: 'backwards'});
  });
}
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

function initFigures(root) {
  for (const figure of root.querySelectorAll('.workflow')) {
    const stages = [...figure.querySelectorAll('.stages button')];
    const label = figure.querySelector('figcaption b');
    const note = figure.querySelector('figcaption span');
    function select(stage) {
      stages.forEach(other => other.setAttribute('aria-pressed', other === stage));
      label.textContent = String(stages.indexOf(stage) + 1).padStart(2, '0');
      note.textContent = stage.dataset.note;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
  model?.addEventListener('change', () => {
    const rates = model.value.split(',');
    root.querySelectorAll('.measures div').forEach((row, index) => {
      row.querySelector('i').style.setProperty('--rate', rates[index] + '%');
      row.querySelector('b').textContent = rates[index] + '%';
    });
  });
}

function initFilm(figure) {
  const video = $('video', figure);
  const start = $('.start-film', figure);
  const jump = $('.jump', figure);
  video.controls = false;
  video.addEventListener('play', () => {
    start.hidden = true;
    video.controls = true;
    video.focus({ preventScroll: true });
    if (!document.fullscreenElement) video.scrollIntoView({ block: 'nearest' });
  });
  function showError() {
    if ($('.film-error', figure)) return;
    start.hidden = true;
    video.controls = true;
    const link = document.createElement('a');
    link.className = 'film-error text-link';
    link.href = video.src;
    link.textContent = '再生できない場合は動画ファイルを開く';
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
  for (const link of $$('.detail-body a[target="_blank"]')) {
    link.addEventListener('click', () => video.pause());
  }
}

function render(id) {
  const index = ids.indexOf(id);
  const template = $('#page-' + id);
  dialog.className = index === -1 ? 'contact-page' : id;
  $('#detail-title').textContent = names[index] || template.dataset.title;
  $('.eyebrow').textContent = (index >= 0 ? '0' + (index + 1) + ' / ' : '') + template.dataset.label;
  $('.detail-body').replaceChildren(template.content.cloneNode(true));
  initFigures(sheet);
  const film = $('.film', sheet);
  if (film) initFilm(film);
  for (const [selector, i] of [['.previous-topic', wrap(index-1)], ['.next-topic', wrap(index+1)]]) {
    const link = $(selector);
    link.href = topics[i].hash;
    $('span', link).textContent = names[i];
    $('i', link)?.remove();
    const icon = document.createElement('i');
    icon.className = 'art ' + ids[i];
    icon.setAttribute('aria-hidden', 'true');
    link.append(icon);
  }
  sheet.scrollTop = 0;
  document.title = $('#detail-title').textContent + ' | 春日裕次';
}

// Keep temporary animation effects together so Back, Escape and repeated clicks
// can interrupt a transition without leaving a hidden card or a blocked page.
let effects = [];
let pending = [];
function resetMotion() {
  pending.forEach(clearTimeout);
  pending = [];
  effects.forEach(effect => effect.cancel());
  effects = [];
  layer.replaceChildren();
}
function after(delay, callback) {
  pending.push(setTimeout(callback, delay));
}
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
function reveal(delay, side = false) {
  play(shade, [{opacity: 0}, {opacity: 1}], 320, delay);
  play(sheet, [
    {opacity: 0, transform: side ? 'translateX(100%)' : 'translateY(25px) scale(.97)'},
    {opacity: 1, transform: 'none'}
  ], 380, delay, side ? 'ease-out' : ease);
  play($('.detail-head .art'), [{transform:'translateY(10px) rotate(-5deg)'},{transform:'rotate(7deg)'}], 500, delay+45);
  $$('.detail-body > article').forEach((item, i) =>
    play(item,[{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],350,delay+90+i*50));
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
  play(layer,[{opacity:1},{opacity:0}],380,1300,'ease-in-out');
  after(1150, () => {
    for (const effect of effects) {
      if (!dialog.contains(effect.effect.target)) effect.cancel();
    }
  });
  reveal(1340);
  after(1680, () => layer.replaceChildren());
  after(2040, resetMotion);
}

function turnPage(index, source) {
  const start = point(source || $('.detail-head .art'));
  layer.style.setProperty('--width', Math.min(245, innerWidth * .54) + 'px');
  const wash = document.createElement('div');
  wash.className = 'wash ' + ids[index];
  layer.append(wash);
  const copy = ghost(topics[index],true);
  const end = middle();
  play(copy,[{transform:pose(start,-16,.14)}, {transform:pose(end)}],360,0,'ease-out');
  play(copy,[{rotate:'0deg'},{rotate:'15deg'}],400,340);
  play(copy,[{backgroundColor:getComputedStyle(copy).backgroundColor},{backgroundColor:'#fff'}],300,60);
  play(wash,[{opacity:0},{opacity:1}],340);
  play(layer,[{opacity:1},{opacity:0}],330,740,'ease-in-out');
  after(490, () => {
    render(ids[index]);
    if (isCarousel()) choose(index);
    $('.close').focus({preventScroll:true});
  });
  after(1080, resetMotion);
}

function openPage(id, animated, source) {
  const index = ids.indexOf(id);
  const wasOpen = dialog.open;
  current = id;
  if (wasOpen && animated && index >= 0) {
    turnPage(index, source);
    return;
  }
  render(id);
  if (isCarousel() && index >= 0) choose(index);
  if (!wasOpen) dialog.showModal();
  if (animated && index >= 0 && gallery.dataset.view === 'cards') {
    deal(index);
  } else if (animated) {
    reveal(0, id === 'contact');
    after(550, resetMotion);
  }
}

function closePage(animated) {
  const index = ids.indexOf(current);
  current = '';
  const finish = () => {
    dialog.close();
    $('.detail-body').replaceChildren();
    resetMotion();
    document.title = title;
  };
  if (!animated) { finish(); return; }
  const cards = index >= 0 && gallery.dataset.view === 'cards';
  const side = index === -1;
  play(sheet,[{opacity:1, transform:'none'}, {opacity:0, transform:side?'translateX(100%)':'translateY(15px) scale(.96)'}], 270, 0, 'ease-in');
  play(shade,[{opacity:1},{opacity:0}],300, cards ? 240 : 0);
  if (!cards) { after(305,finish); return; }
  if (isCarousel()) choose(index);
  const node = topics[index];
  layer.style.setProperty('--width', node.offsetWidth + 'px');
  const wash = document.createElement('div');
  wash.className = 'wash ' + ids[index];
  layer.append(wash);
  const copy = ghost(node,true);
  play(wash,[{opacity:0},{opacity:1,offset:.45},{opacity:0}],555,0,'ease-in-out');
  play(copy,[{transform:pose(point($('.detail-head .art')),-10,.38),opacity:0},
             {transform:pose(middle()),opacity:1,offset:.29,easing:spring},
             {transform:origin(node),opacity:1}],850,0,'linear');
  play(node,[{opacity:0},{opacity:1}],160,665);
  play(copy,[{filter:'opacity(1)'},{filter:'opacity(0)'}],135,710);
  after(850, finish);
}

function update(id, source, animate = true) {
  $('video', sheet)?.pause();
  const animated = animate && !reduced.matches;
  resetMotion();
  if (id) openPage(id, animated, source);
  else closePage(animated);
}
function navigate(id, source) {
  if (id === current) return;
  const url = new URL(location.href);
  url.hash = id;
  const method = current ? 'replaceState' : 'pushState';
  if (!id && history.state?.portfolio) {
    history.back();
    update('', source);
    return;
  }
  history[method]({portfolio: !current || history.state?.portfolio}, '', url);
  update(id, source);
}
function fromLocation() {
  const id = location.hash.slice(1);
  const target = ids.includes(id) || id === 'contact' ? id : '';
  if (target !== current) update(target, null, false);
}

document.addEventListener('click', async event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    if (dragged && event.detail && deck.contains(link)) { dragged = false; return; }
    const id = link.hash.slice(1);
    if (link.matches('.logo')) { choose(2); setView('cards'); window.scrollTo(0,0); }
    if (link.matches('.topic') && isCarousel() && link.dataset.place !== '0') { choose(ids.indexOf(id)); return; }
    navigate(id, link);
  }
  if (event.target.closest('.close') || event.target === shade) navigate('');
  const copy = event.target.closest('.copy');
  if (copy) {
    try {
      await navigator.clipboard.writeText(copy.dataset.handle);
      copy.textContent = 'コピーしました';
    } catch {
      copy.textContent = copy.dataset.handle;
      getSelection().selectAllChildren(copy);
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copy.textContent = 'IDをコピー'; }, 1800);
  }
});

dialog.addEventListener('cancel', e => { e.preventDefault(); navigate(''); });
dialog.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  const text = [...new FormData(form).values()].map(v => v.trim()).filter(Boolean).join('\n\n');
  const output = $('output', form);
  try {
    await navigator.clipboard.writeText(text);
    output.textContent = '文面をコピーしました。';
  } catch {
    output.textContent = text;
    getSelection().selectAllChildren(output);
  }
});
dialog.addEventListener('input', e => {
  if (e.target.form) $('output', e.target.form).textContent = '';
});
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
  if (e.defaultPrevented || e.target.closest('video, input, textarea, select, .stages, [contenteditable]')) return;
  const delta = e.key === 'ArrowRight' ? 1 : -1;
  if (dialog.open) {
    if (ids.includes(current) && !layer.childElementCount) navigate(ids[wrap(ids.indexOf(current)+delta)]);
    return;
  }
  e.preventDefault();
  const focused = topics.indexOf(document.activeElement);
  choose((focused < 0 ? center : focused) + delta);
  topics[center].focus({preventScroll:isCarousel()});
});
window.addEventListener('hashchange', fromLocation);
window.addEventListener('popstate', fromLocation);
fromLocation();
