(async()=>{
'use strict';
const $=s=>document.querySelector(s),stage=$('#stage'),rail=$('#rail'),dialog=$('#detail');
const mobileView = matchMedia('(max-width: 760px), (hover: none) and (pointer: coarse) and (max-width: 960px)');
let projects=[],visible=[],active=0,filter='全部',list=false,expanded=false,lastWheel=0,returnFocus=null;
let returnScrollPosition = 0;
let cards = [], wheelCards = [], wheelPadding = 0, wheelStep = 1;
let wheelFrame = 0, wheelIdle = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
$('#themeToggle').onclick=()=>{const light=document.body.dataset.theme!=='light';document.body.dataset.theme=light?'light':'dark';$('#themeToggle').textContent=light?'黑底':'白底';$('#themeToggle').setAttribute('aria-label',light?'切换为黑色背景':'切换为白色背景')};
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
try {
  if (Array.isArray(window.PORTFOLIO_DATA)) {
    projects = window.PORTFOLIO_DATA;
  } else {
    const res = await fetch('projects.json');
    if (!res.ok) throw Error('HTTP ' + res.status);
    projects = await res.json();
  }
} catch {
  const message = $('#empty');
  message.textContent = '项目暂时未能载入，请刷新页面重试。';
  message.hidden = false;
  return;
}
$('#total').textContent=String(projects.length).padStart(2,'0');
function categories(){let cats=['全部','VR / MR','AI','游戏','影像','合作'];$('#filters').innerHTML=cats.map(c=>{const n=projects.filter(p=>matches(p,c)).length;return `<button aria-pressed="${c===filter}" data-filter="${c}">${c}<sup>${n}</sup></button>`}).join('');$('#filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render();categories()});}
function matches(p,c){return c==='全部'||(c==='VR / MR'?['VR','MR'].includes(p.category):p.category===c)}
function render() {
  visible = projects.filter(p => matches(p, filter));
  active = 0;
  rail.innerHTML = visible.map((p, i) => {
    const position = visible.length === 1 ? .5 : i / (visible.length - 1);
    const backCovers = p.sections.flatMap(section => section.images)
      .filter(image => image.src !== p.hero)
      .slice(0, 2)
      .map((image, index) => `<span class="album-back back-${index}" style="background-image:url(${esc(image.src)})" aria-hidden="true"></span>`)
      .join('');
    const loading = mobileView.matches && i > 1 ? 'lazy' : 'eager';
    return `<div class="wheel-slot"><button class="project-card" style="--x:${15 + position * 70}%;--y:${74 - position * 45}%;--z:${i + 1}" data-id="${esc(p.id)}" data-i="${i}" aria-label="查看${esc(p.title)}">
      ${backCovers}
      <span class="album-kicker" aria-hidden="true">KAOJUN / SELECTED WORKS</span>
      <img src="${esc(p.hero)}" alt="" draggable="false" loading="${loading}" decoding="async">
      <span class="album-title" aria-hidden="true">${esc(p.title)}<small>${esc(p.year)} / ${esc(p.category)}</small></span>
      <span class="card-label">${String(i + 1).padStart(2, '0')} / ${esc(p.title)}</span>
    </button></div>`;
  }).join('');
  cards = Array.from(rail.querySelectorAll('.project-card'));
  const preview = event => {
    if (!mobileView.matches) select(Number(event.currentTarget.dataset.i));
  };
  for (const card of cards) {
    card.addEventListener('pointerenter', preview);
    card.addEventListener('focus', preview);
  }
  $('#empty').hidden = Boolean(visible.length);
  $('#openSelected').disabled = visible.length === 0;
  select(0, visible.length === 1);
  buildMobileWheel();
}

function select(index, expand = true) {
  if (!visible.length) return;
  expanded = expand;
  active = (index + visible.length) % visible.length;
  const project = visible[active];
  cards.forEach((card, i) => {
    card.classList.toggle('active', i === active);
    card.classList.toggle('before', i < active);
    card.classList.toggle('after', i > active);
    card.setAttribute('aria-current', i === active ? 'true' : 'false');
  });
  layout();
  $('#counter').textContent = String(active + 1).padStart(2, '0') + ' / ' + String(visible.length).padStart(2, '0');
  $('#projectMeta').textContent = project.category + ' / ' + project.year;
  $('#projectTitle').textContent = project.title;
  $('#projectSub').textContent = project.sub;
  $('#progress').style.setProperty('--progress', ((active + 1) / visible.length * 100) + '%');
}

function buildMobileWheel() {
  clearTimeout(wheelIdle);
  rail.querySelectorAll('[data-wheel-edge]').forEach(card => card.remove());
  wheelCards = [];
  if (!mobileView.matches || !cards.length) return;

  const duplicate = card => {
    const slot = card.parentElement.cloneNode(true);
    const copy = slot.firstElementChild;
    slot.dataset.wheelEdge = '';
    copy.removeAttribute('aria-current');
    copy.setAttribute('aria-hidden', 'true');
    copy.tabIndex = -1;
    return slot;
  };
  // Wrap the neighbors at each end, then recenter on the corresponding real card after snapping.
  wheelPadding = Math.min(3, cards.length - 1);
  if (wheelPadding) {
    rail.prepend(...cards.slice(-wheelPadding).map(duplicate));
    rail.append(...cards.slice(0, wheelPadding).map(duplicate));
  }
  wheelCards = Array.from(rail.querySelectorAll('.project-card'));
  sizeMobileWheel();
}

function sizeMobileWheel() {
  if (!wheelCards.length) return;
  const first = wheelCards[0].parentElement;
  const last = wheelCards.at(-1).parentElement;
  wheelStep = wheelCards.length > 1 ? (last.offsetTop - first.offsetTop) / (wheelCards.length - 1) : 1;
  scrollWheelTo(wheelPadding + active, 'instant');
}

function scrollWheelTo(slot, behavior) {
  stage.scrollTo({top: slot * wheelStep, behavior});
  if (behavior === 'instant') paintMobileWheel();
}

function paintMobileWheel() {
  if (!wheelCards.length || !wheelStep) return;
  const position = stage.scrollTop / wheelStep;
  const nearest = Math.max(0, Math.min(wheelCards.length - 1, Math.round(position)));
  const index = Number(wheelCards[nearest].dataset.i);
  if (index !== active) select(index, false);
  wheelCards.forEach((card, i) => {
    const offset = Math.max(-3.6, Math.min(3.6, i - position));
    const distance = Math.abs(offset);
    card.style.setProperty('--wheel-scale', Math.max(.63, 1 - distance * .17));
    card.style.setProperty('--wheel-tip', (-offset * 15) + 'deg');
    card.style.setProperty('--wheel-twist', (Math.min(1, distance) * -5 + offset * 1.1) + 'deg');
    card.style.setProperty('--wheel-shift', (offset * 8) + 'px');
    card.style.setProperty('--wheel-opacity', Math.max(.18, 1 - distance * .24));
    card.parentElement.style.setProperty('--wheel-z', i === nearest ? 50 : 40 - Math.round(distance * 8));
    card.toggleAttribute('data-wheel-front', i === nearest);
  });
}

function settleMobileWheel() {
  if (!wheelPadding || !wheelStep || !wheelCards.length) return;
  const slot = Math.round(stage.scrollTop / wheelStep);
  const duplicate = wheelCards[slot]?.parentElement.hasAttribute('data-wheel-edge');
  if (duplicate) scrollWheelTo(wheelPadding + active, 'instant');
}

stage.addEventListener('scroll', () => {
  if (!wheelCards.length) return;
  cancelAnimationFrame(wheelFrame);
  wheelFrame = requestAnimationFrame(paintMobileWheel);
  clearTimeout(wheelIdle);
  wheelIdle = setTimeout(settleMobileWheel, 155);
}, {passive: true});

rail.addEventListener('click', event => {
  const card = event.target.closest('.project-card');
  if (!card) return;
  const index = Number(card.dataset.i);
  const slot = wheelCards.indexOf(card);
  if (mobileView.matches && event.detail && slot !== Math.round(stage.scrollTop / wheelStep)) {
    const behavior = reducedMotion.matches ? 'instant' : 'smooth';
    scrollWheelTo(slot, behavior);
    return;
  }
  settleMobileWheel();
  open(card.dataset.id, true, cards[index]);
});

stage.addEventListener('keydown', event => {
  if (!mobileView.matches || !wheelCards.length || dialog.open) return;
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const offset = event.key === 'ArrowDown' ? 1 : -1;
  const next = Math.max(0, Math.min(wheelCards.length - 1, Math.round(stage.scrollTop / wheelStep) + offset));
  scrollWheelTo(next, reducedMotion.matches ? 'instant' : 'smooth');
});

function layout(){
 if (mobileView.matches || list) return;
 const box=$('#stage').getBoundingClientRect(),w=box.width,h=box.height;
 const span=visible.length>1?w*.98:0,slope=-Math.min(.48,h*.82/Math.max(span,1)),step=visible.length>1?span/(visible.length-1):0;
 const cw=Math.min(180,h*.56),ch=cw,aw=Math.min(340,h*.90),ah=aw;
 const push=Math.max(0,aw/2+cw*.52/2+96-step);
 const activeY=h*.40-span*slope/2+active*step*slope,pad=Math.max(0,Math.min(20,(h-aw)/2));
 const offsetY=expanded?Math.max(aw/2+pad,Math.min(h-aw/2-pad,activeY))-activeY:0;
 cards.forEach((b,j)=>{
 const isActive=expanded&&j===active;
 const shift=expanded?(j<active?-push:j>active?push:0):0;
 const origin=w/2-span/2;const focus=origin+active*step;const keep=expanded?Math.max(0,aw/2+40-focus)+Math.min(0,w-aw/2-40-focus):0;
 const x=origin+j*step+shift+keep;
 const y=h*.40-span*slope/2+j*step*slope+shift*slope+offsetY;
 b.style.setProperty('--x',x+'px');b.style.setProperty('--y',y+'px');
 b.style.setProperty('--w',(isActive?aw:cw)+'px');b.style.setProperty('--h',(isActive?ah:ch)+'px');
 b.classList.toggle('expanded',isActive);
 });
}
$('#stage').addEventListener('pointerleave',()=>{expanded=false;layout()});
window.addEventListener('resize', () => mobileView.matches ? sizeMobileWheel() : layout());
mobileView.addEventListener('change', () => {
  buildMobileWheel();
  layout();
});
$('#stage').addEventListener('wheel',e=>{if(list || mobileView.matches)return;e.preventDefault();const now=Date.now();if(now-lastWheel>150){select(active+(e.deltaY+e.deltaX>0?1:-1));lastWheel=now}},{passive:false});
$('#archive').addEventListener('keydown',e=>{if(dialog.open || mobileView.matches)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(active+(e.key==='ArrowRight'?1:-1))}if(e.key==='Enter'&&e.target===document.body)open(visible[active].id)});
$('#openSelected').onclick=()=>open(visible[active].id, true, $('#openSelected'));
$('#viewToggle').onclick=()=>{list=!list;$('#archive').classList.toggle('list',list);$('#viewToggle').textContent=list?'空间 ↗':'清单 ↗';$('#viewToggle').setAttribute('aria-label',list?'切换为空间视图':'切换为清单视图');layout()};
function renderSection(section, index) {
  const links = (section.links || []).filter(link => /^https:\/\//i.test(link.url));
  const sourceLinks = links.length
    ? `<ul class="section-links">${links.map(link => `<li><a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.title)}</a></li>`).join('')}</ul>`
    : '';
  const images = section.images.length
    ? `<div class="section-images">${section.images.map(image => `<figure><img src="${esc(image.src)}" alt="${esc(image.caption)}" loading="lazy" tabindex="0" role="button" aria-label="放大查看${esc(image.caption)}"><figcaption>${esc(image.caption)}</figcaption></figure>`).join('')}</div>`
    : '';
  const videos = section.videos?.length
    ? `<div class="section-videos">${section.videos.map(video => `<figure>
        <video controls playsinline preload="none" poster="${esc(video.poster)}" aria-label="${esc(video.title)}">
          <source src="${esc(video.src)}" type="video/mp4">
          <a href="${esc(video.src)}">打开视频文件</a>
        </video>
        <figcaption>${esc(video.title)}</figcaption>
      </figure>`).join('')}</div>`
    : '';
  return `<section class="project-section">
    <div class="section-copy">
      <span class="num">${String(index + 1).padStart(2, '0')} / PROJECT ARCHIVE</span>
      <h2>${esc(section.title)}</h2>
      ${section.sub ? `<p>${esc(section.sub)}</p>` : ''}
      ${section.body ? `<p>${esc(section.body)}</p>` : ''}
      ${sourceLinks}
    </div>
    ${videos ? `<div class="section-media">${videos}${images}</div>` : images}
  </section>`;
}

function open(id, update = true, trigger = null) {
  const index = projects.findIndex(project => project.id === id);
  if (index < 0 || (dialog.open && dialog.dataset.project === id)) return;
  const project = projects[index];
  if (!dialog.open) {
    returnFocus = trigger;
    returnScrollPosition = window.scrollY;
    document.body.classList.add('modal-open');
    dialog.showModal();
  }
  dialog.dataset.project = id;
  $('#detailIndex').textContent = String(index + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0') + ' — ' + project.year;
  const intro = project.sections[0].body.split('\n\n')[0];
  $('#article').innerHTML = `<div class="detail-heading">
    <div><span class="eyebrow">${esc(project.category)} / ${esc(project.year)} / KAOJUN</span><h1>${esc(project.title)}</h1></div>
    <p>${esc(project.sub)}<br>${esc(intro).replace(/\n/g, '<br>')}</p>
  </div><img class="detail-hero" src="${esc(project.hero)}" alt="${esc(project.title)}主画面">`
    + project.sections.map(renderSection).join('')
    + '<div class="detail-end"><button id="endBack">↙ 返回作品目录</button><button id="endNext">下一个项目 ↗</button></div>';

  $('#previous').onclick = () => open(projects[(index - 1 + projects.length) % projects.length].id);
  $('#next').onclick = $('#endNext').onclick = () => open(projects[(index + 1) % projects.length].id);
  $('#endBack').onclick = close;
  $('#article').querySelectorAll('.section-images img').forEach(image => {
    const zoom = () => {
      const box = document.createElement('div');
      box.className = 'lightbox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-label', '图片放大预览');
      box.innerHTML = `<button aria-label="关闭图片">关闭 ×</button><img src="${esc(image.src)}" alt="${esc(image.alt)}">`;
      box.addEventListener('click', () => {
        box.remove();
        image.focus({preventScroll: true});
      });
      dialog.append(box);
      box.querySelector('button').focus();
    };
    image.onclick = zoom;
    image.onkeydown = event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      zoom();
    };
  });
  dialog.scrollTop = 0;
  if (update) history.pushState(null, '', '#project/' + id);
}

dialog.addEventListener('play', event => {
  for (const video of dialog.querySelectorAll('video')) {
    if (video !== event.target) video.pause();
  }
}, true);

function dismissDetail() {
  dialog.querySelector('.lightbox')?.remove();
  dialog.querySelectorAll('video').forEach(video => video.pause());
  dialog.close();
  delete dialog.dataset.project;
  document.body.classList.remove('modal-open');
  if (returnFocus?.isConnected) {
    returnFocus.focus({preventScroll: true});
    if (mobileView.matches) window.scrollTo({top: returnScrollPosition, behavior: "instant"});
  }
}

function close() {
  dismissDetail();
  history.replaceState(null, '', '#archive');
  if (!returnFocus?.isConnected) $('#archive').scrollIntoView({behavior: 'instant'});
}

$('#closeDetail').onclick = close;
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  const lightbox = dialog.querySelector('.lightbox');
  if (lightbox) lightbox.click();
  else close();
});
window.addEventListener('hashchange', route);
window.addEventListener('popstate', route);

function route() {
  const match = location.hash.match(/^#project\/([a-z0-9-]+)$/i);
  if (match) open(match[1], false);
  else if (dialog.open) dismissDetail();
}
categories();render();route();
})();
