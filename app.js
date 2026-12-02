(async()=>{
'use strict';
const $=s=>document.querySelector(s),rail=$('#rail'),dialog=$('#detail');let projects=[],visible=[],active=0,filter='全部',list=false,expanded=false,lastWheel=0,returnFocus=null;
$('#themeToggle').onclick=()=>{const light=document.body.dataset.theme!=='light';document.body.dataset.theme=light?'light':'dark';$('#themeToggle').textContent=light?'黑底':'白底';$('#themeToggle').setAttribute('aria-label',light?'切换为黑色背景':'切换为白色背景')};
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
try{const res=await fetch('projects.json');if(!res.ok)throw Error('HTTP '+res.status);projects=await res.json();}catch(e){$('#projectTitle').textContent='项目暂时未能载入';$('#projectSub').textContent='请刷新页面重试。';return;}
$('#total').textContent=String(projects.length).padStart(2,'0');
function categories(){let cats=['全部','VR / MR','AI','游戏','影像','合作'];$('#filters').innerHTML=cats.map(c=>{const n=projects.filter(p=>matches(p,c)).length;return `<button aria-pressed="${c===filter}" data-filter="${c}">${c}<sup>${n}</sup></button>`}).join('');$('#filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render();categories()});}
function matches(p,c){return c==='全部'||(c==='VR / MR'?['VR','MR'].includes(p.category):p.category===c)}
function render(){visible=projects.filter(p=>matches(p,filter));active=0;rail.innerHTML=visible.map((p,i)=>{const t=visible.length===1?.5:i/(visible.length-1);return `<button class="project-card" style="--x:${15+t*70}%;--y:${74-t*45}%;--z:${i+1}" data-id="${esc(p.id)}" data-i="${i}" aria-label="查看${esc(p.title)}">${p.sections.flatMap(s=>s.images).filter(im=>im.src!==p.hero).slice(0,2).map((im,k)=>`<span class="album-back back-${k}" style="background-image:url(${im.src})" aria-hidden="true"></span>`).join('')}<span class="album-kicker" aria-hidden="true">KAOJUN / SELECTED WORKS</span><img src="${p.hero}" alt="${esc(p.title)}" draggable="false"><span class="album-title" aria-hidden="true">${esc(p.title)}<small>${p.year} / ${p.category}</small></span><span class="card-label">${String(i+1).padStart(2,'0')} / ${esc(p.title)}</span></button>`}).join('');rail.querySelectorAll('button').forEach(b=>{b.addEventListener('pointerenter',()=>select(+b.dataset.i));b.addEventListener('focus',()=>select(+b.dataset.i));b.addEventListener('click',()=>open(visible[+b.dataset.i].id));});select(0,visible.length===1);}
function select(i,expand=true){if(!visible.length)return;expanded=expand;active=(i+visible.length)%visible.length;const p=visible[active];rail.querySelectorAll('.project-card').forEach((b,j)=>{b.classList.toggle('active',j===active);b.classList.toggle('before',j<active);b.classList.toggle('after',j>active);b.setAttribute('aria-current',j===active?'true':'false')});layout();$('#counter').textContent=String(active+1).padStart(2,'0')+' / '+String(visible.length).padStart(2,'0');$('#projectMeta').textContent=p.category+' / '+p.year;$('#projectTitle').textContent=p.title;$('#projectSub').textContent=p.sub;$('#progress').style.setProperty('--progress',((active+1)/visible.length*100)+'%');}
function layout(){
 const box=$('#stage').getBoundingClientRect(),w=box.width,h=box.height,mobile=w<700;
 const span=visible.length>1?w*.98:0,slope=-Math.min(.48,h*.82/Math.max(span,1)),step=visible.length>1?span/(visible.length-1):0;
 const cw=mobile?86:Math.min(180,h*.56),ch=cw,aw=mobile?194:Math.min(340,h*.90),ah=aw;
 const push=Math.max(0,aw/2+cw*.52/2+96-step);
 const activeY=h*.40-span*slope/2+active*step*slope,pad=Math.max(0,Math.min(20,(h-aw)/2));
 const offsetY=expanded?Math.max(aw/2+pad,Math.min(h-aw/2-pad,activeY))-activeY:0;
 rail.querySelectorAll('.project-card').forEach((b,j)=>{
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
window.addEventListener('resize',layout);
$('#stage').addEventListener('wheel',e=>{if(list)return;e.preventDefault();const now=Date.now();if(now-lastWheel>150){select(active+(e.deltaY+e.deltaX>0?1:-1));lastWheel=now}},{passive:false});
$('#archive').addEventListener('keydown',e=>{if(dialog.open)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(active+(e.key==='ArrowRight'?1:-1))}if(e.key==='Enter'&&e.target===document.body)open(visible[active].id)});
$('#openSelected').onclick=()=>open(visible[active].id);
$('#viewToggle').onclick=()=>{list=!list;$('#archive').classList.toggle('list',list);$('#viewToggle').textContent=list?'空间 ↗':'清单 ↗';$('#viewToggle').setAttribute('aria-label',list?'切换为空间视图':'切换为清单视图');layout()};
function open(id,update=true){const idx=projects.findIndex(p=>p.id===id);if(idx<0)return;const p=projects[idx];if(!dialog.open){returnFocus=document.activeElement;dialog.showModal();document.body.classList.add('modal-open')}
$('#detailIndex').textContent=String(idx+1).padStart(2,'0')+' / '+String(projects.length).padStart(2,'0')+' — '+p.year;
const intro=p.sections[0].body.split('\n\n')[0];$('#article').innerHTML=`<div class="detail-heading"><div><span class="eyebrow">${esc(p.category)} / ${esc(p.year)} / KAOJUN</span><h1>${esc(p.title)}</h1></div><p>${esc(p.sub)}<br>${esc(intro).replace(/\n/g,'<br>')}</p></div><img class="detail-hero" src="${p.hero}" alt="${esc(p.title)}主画面">`+p.sections.map((s,i)=>`<section class="project-section"><div class="section-copy"><span class="num">${String(i+1).padStart(2,'0')} / PROJECT ARCHIVE</span><h2>${esc(s.title)}</h2>${s.sub?`<p>${esc(s.sub)}</p>`:''}<p>${esc(s.body)}</p></div><div class="section-images">${s.images.map(im=>`<figure><img src="${im.src}" alt="${esc(im.caption)}" loading="lazy" tabindex="0" role="button" aria-label="放大查看${esc(im.caption)}"><figcaption>${esc(im.caption)}</figcaption></figure>`).join('')}</div></section>`).join('')+`<div class="detail-end"><button id="endBack">↙ 返回作品目录</button><button id="endNext">下一个项目 ↗</button></div>`;
$('#previous').onclick=()=>open(projects[(idx-1+projects.length)%projects.length].id);$('#next').onclick=$('#endNext').onclick=()=>open(projects[(idx+1)%projects.length].id);$('#endBack').onclick=close;
$('#article').querySelectorAll('.section-images img').forEach(im=>{const zoom=()=>{const box=document.createElement('div');box.className='lightbox';box.setAttribute('role','dialog');box.setAttribute('aria-label','图片放大预览');box.innerHTML=`<button aria-label="关闭图片">关闭 ×</button><img src="${im.src}" alt="${esc(im.alt)}">`;box.onclick=()=>box.remove();dialog.append(box);box.querySelector('button').focus();};im.onclick=zoom;im.onkeydown=e=>{if(e.key==='Enter')zoom()}});
dialog.scrollTop=0;if(update)history.pushState(null,'','#project/'+id);
}
function close(){dialog.querySelector('.lightbox')?.remove();dialog.close();document.body.classList.remove('modal-open');history.replaceState(null,'','#archive');returnFocus?.focus({preventScroll:true});}
$('#closeDetail').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();const box=dialog.querySelector('.lightbox');if(box)box.remove();else close()});
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);
function route(){const m=location.hash.match(/^#project\/(.+)$/);if(m)open(decodeURIComponent(m[1]),false);else if(dialog.open){dialog.close();document.body.classList.remove('modal-open')}}
categories();render();route();
})();
