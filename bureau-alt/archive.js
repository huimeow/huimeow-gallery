const $=s=>document.querySelector(s);
const scenes=['管理局大樓','城南軍區','破敗的城市街景','下雪的北境分部'];
let current=0,timer,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function button(parent,label,fn){const el=document.createElement('button');el.textContent=label;el.onclick=fn;parent.append(el);return el}
const visual = $('#visual');
const portraitCover = matchMedia('(max-width:730px)');
const sceneUrl = index => 'art/' + (portraitCover.matches && index !== 0 ? 'portrait-' : 'scene') + index + '.svg' + (portraitCover.matches && index === 3 ? '?v=north-facade' : '');
scenes.forEach((name, index) => {
  const image = new Image();
  image.src = sceneUrl(index);
  image.alt = '';
  image.classList.toggle('on', index === 0);
  visual.append(image);
});
portraitCover.addEventListener('change', () => {
  Array.from(visual.children).forEach((image,index) => { image.src = sceneUrl(index); });
});
let coverVisible=true;
function autoplay() {
  clearInterval(timer);
  if (!coverVisible || !playing || document.hidden) return;
  timer = setInterval(() => {
    visual.children[current].classList.remove('on');
    current = (current + 1) % scenes.length;
    visual.children[current].classList.add('on');
  }, 4000);
}
new IntersectionObserver(([e])=>{coverVisible=e.isIntersecting;autoplay()}).observe(visual);
document.addEventListener('visibilitychange', autoplay);
const placePhotos = {
  "管理局大樓": "bureau-hq",
  "配對中心": "matching-center",
  "哨兵嚮導宿舍": "dormitory",
  "城南邊境軍區": "south-camp",
  "？案？？部": "snow-base",
  "大型變異獸巢": "north-nest",
  "密集變異獸巢穴": "south-nests"
};
const bureauText='管理局負責管理哨兵與嚮導，也是統籌變異獸任務的最高機構。每當市區出現變異獸，便由管理局向哨兵與嚮導派發任務。';
const matchingText='哨兵與嚮導通常兩人一組。搭檔由配對中心指派，雙方通常無權拒絕。失去搭檔時，中心會重新安排配對。軍區小隊可採多人編制，新進成員仍由中心派任。';
const southText='近年來，城南邊境陸續出現大量變異獸巢穴。管理局因此成立專責小隊，處理這一帶的威脅。由於人手短缺，隊內通常由一名嚮導負責多名哨兵的精神疏導。';
const sites = [
 ['管理局大樓',50.0,30.7,bureauText,'M5 21V9l6-4v16m0-16 7 3v13M3 21h18M7 11v2m0 2v2m7-7v2m0 2v2m3-5v2'],
 ['配對中心',34.19,43.87,matchingText,'M10 8 8 6a4 4 0 0 0-6 6l4 4a4 4 0 0 0 6 0l2-2m0 2 2 2a4 4 0 0 0 6-6l-4-4a4 4 0 0 0-6 0l-2 2m-2 4 8-6'],
 ['哨兵嚮導宿舍',68.59,51.82,'宿舍坐落在市區，幾棟住宅圍著一座安靜的中庭。結束任務後，哨兵與嚮導可以在這裡休息。對感官仍然緊繃的哨兵來說，隔開街上的車聲與人潮，是慢慢放鬆下來的第一步。','M3 21V4m18 17V4M3 11h18M3 18h18M6 8h3m3 0h6M6 15h3m3 0h6'],
 ['城南邊境軍區',41.25,67.39,southText,'M2 20 12 4l10 16H2Zm6 0 4-8 4 8m-9-1-2 2m14-2 2 2'],
 ['密集變異獸巢穴',72.29,81.21,'城南邊境的廢棄街區裡，變異獸巢穴沿著荒廢的道路成群出現。部分變異獸吞食人類後，能模仿對方的聲音，甚至保留生前的記憶。從巢穴深處傳來的求救聲，未必來自倖存者。','M2 13l2-5 5-1 3 4-3 4-5 1Zm10-7 3-4 5 2 1 4-5 3Zm0 13 1-5 6-2 3 4-3 5-5 1Z'],
 ['？案？？部',30.86,15.29,'▓▒ 0x7F ⟋⟋ 檔▧案損毀 ░  敬▰請⌁期▒待  ⟡  4F ▓▧ 01','M3 20V9l9-6 9 6v11H3Zm3-8h12m-12 3h12m-12 3h8'],
 ['大型變異獸巢',62.82,37.28,'▒░ N–▧9  訊▓號中斷 ⟋  敬⌁請░期▰待  ▧ 11Ø ▒▓','M2 19 4 10l4-2 3-5 5 4 4 1 2 11Zm5-1 2-5 3-3 4 2 2 6M5 7 3 4m16 2 2-3'],
 ['西側未知區域',13.52,42.31],
 ['東側未知區域',87.15,60.03]
];
const map = $('#map');
const panel = $('#place-file');
const leader = map.querySelector('.leader path');
let activePin;
let closeTimer;
function closeFile() {
  clearTimeout(closeTimer);
  activePin?.setAttribute('aria-pressed','false');
  activePin?.removeAttribute('aria-describedby');
  activePin = null;
  for (const element of [leader,panel]) element.getAnimations().forEach(animation => animation.cancel());
  panel.hidden = true;
  leader.removeAttribute('d');
}
const desktopFiles = matchMedia('(min-width:731px)');
const fileLayer = document.createElement('div');
fileLayer.className = 'file-overlay';
document.body.append(fileLayer);
function mountFileLayer() {
  closeFile();
  const host = desktopFiles.matches ? fileLayer : map;
  host.append(leader.ownerSVGElement, panel);
}
desktopFiles.addEventListener('change', mountFileLayer);
mountFileLayer();

function positionFile() {
  if (!activePin) return;
  const mapBox = map.getBoundingClientRect();
  const bounds = desktopFiles.matches ? fileLayer.getBoundingClientRect() : mapBox;
  const anchor = activePin.getBoundingClientRect();
  const x = anchor.left - bounds.left + anchor.width / 2;
  const y = anchor.top - bounds.top + anchor.height / 2;
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const clamp = (value,start,end)=>Math.max(start,Math.min(value,end));
  const box = activePin.modelBounds;
  const gap = 22;
  // Reserve the full projected silhouette plus the pin, lift and glow.
  const west = Math.min(anchor.left,box ? mapBox.left+box.left*mapBox.width : anchor.left)-gap;
  const east = Math.max(anchor.right,box ? mapBox.left+box.right*mapBox.width : anchor.right)+gap;
  const north = Math.min(anchor.top,box ? mapBox.top+box.top*mapBox.height : anchor.top)-gap;
  const south = Math.max(anchor.bottom,box ? mapBox.top+box.bottom*mapBox.height : anchor.bottom)+gap;
  panel.style.maxWidth='';
  panel.style.maxHeight='';
  panel.style.minHeight='';
  panel.style.paddingTop='';
  const sideRoom=Math.max(west,vw-east)-12;
  const verticalRoom=Math.max(north,vh-south)-12;
  const lateral=sideRoom>=panel.offsetWidth ||
    (sideRoom>=300 && (desktopFiles.matches || verticalRoom<panel.offsetHeight));
  if(lateral)panel.style.maxWidth=sideRoom+'px';
  const available=lateral?vh-24:Math.max(1,verticalRoom);
  if(panel.offsetHeight>available){
    panel.style.minHeight='0';
    panel.style.maxHeight=available+'px';
    panel.style.paddingTop='12px';
  }
  const w=panel.offsetWidth,h=panel.offsetHeight;
  const left=(lateral ? (west>vw-east ? west-w : east) :
    clamp(x+bounds.left-w/2,12,vw-w-12))-bounds.left;
  const top=(lateral ? clamp(y+bounds.top-h/2,12,vh-h-12) :
    (north>vh-south ? north-h : south))-bounds.top;
  panel.style.left = left+'px';
  panel.style.top = top+'px';
  const endX = clamp(x,left,left+w);
  const endY = clamp(y,top,top+h);
  const bend = endX + Math.sign(x-endX)*Math.min(16,Math.abs(x-endX)/2);
  leader.setAttribute('d','M'+x+' '+y+' L'+bend+' '+endY+' L'+endX+' '+endY);
}
function showFile(pin,name,description) {
  clearTimeout(closeTimer);
  if (pin===activePin) return;
  closeFile();
  activePin = pin;
  const photo = placePhotos[name];
  panel.classList.toggle('bureau-glass', Boolean(photo));
  if (photo) panel.style.setProperty('--place-photo', 'url("art/' + photo + '.webp")');
  else panel.style.removeProperty('--place-photo');
  pin.setAttribute('aria-pressed','true');
  pin.setAttribute('aria-describedby','place-file');
  $('#region').textContent=window.archiveTranslate(name);
  $('#desc').textContent=window.archiveTranslate(description);
  panel.hidden=false;
  positionFile();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const anchor = pin.getBoundingClientRect();
    const card = panel.getBoundingClientRect();
    const dx = anchor.left + anchor.width/2 - card.left - card.width/2;
    const dy = anchor.top + anchor.height/2 - card.top - card.height/2;
    const distance = Math.hypot(dx,dy) || 1;
    panel.style.transformOrigin = (dx > 0 ? 'right' : 'left')+' '+(dy > 0 ? 'bottom' : 'top');
    leader.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:190,easing:'ease-out'});
    panel.animate([
      {opacity:0,transform:'translate('+dx/distance*10+'px,'+dy/distance*10+'px) scale(.975)'},
      {opacity:1,transform:'translate(0,0) scale(1)'}
    ],{duration:290,delay:85,fill:'backwards',easing:'cubic-bezier(.2,.75,.2,1)'});
  }
}
const wideLocations = {"管理局大樓": [50.0, 24.03], "配對中心": [34.19, 41.4], "哨兵嚮導宿舍": [68.59, 49.47], "城南邊境軍區": [41.25, 65.28], "密集變異獸巢穴": [72.29, 81.41], "？案？？部": [30.86, 10.93], "大型變異獸巢": [62.82, 37.83], "西側未知區域": [13.52, 40.65], "東側未知區域": [87.15, 59.12]};
function positionMarker(pin,x,y,name) {
  pin.dataset.location = name;
  pin.style.left=x+'%';
  pin.style.top=y+'%';
  const [wideX,wideY] = wideLocations[name];
  pin.style.setProperty('--wide-x',wideX+'%');
  pin.style.setProperty('--wide-y',wideY+'%');
}
sites.forEach(([name,x,y,description,drawing]) => {
  if (!drawing) {
    const marker = document.createElement('span');
    marker.className = 'unknown-marker';
    marker.textContent = '？';
    marker.setAttribute('role','img');
    marker.setAttribute('aria-label',name);
    positionMarker(marker,x,y,name);
    map.append(marker);
    return;
  }
  const show=()=>showFile(pin,name,description);
  let tapCloses = false;
  const pin=button(map,'',() => {
    if (tapCloses) closeFile();
    else show();
    tapCloses = false;
  });
  pin.addEventListener('pointerdown', event => {
    tapCloses = event.pointerType !== 'mouse' && activePin === pin;
  });
  pin.addEventListener('pointercancel', () => { tapCloses = false; });
  pin.className='survey-pin';
  positionMarker(pin,x,y,name);
  pin.setAttribute('aria-label',name);
  pin.setAttribute('aria-pressed','false');
  pin.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+drawing+'"/></svg>';
  pin.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse') show()});
  pin.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse') closeTimer=setTimeout(closeFile,320)});
  pin.addEventListener('focus',()=>{if(pin.matches(':focus-visible')) show()});
});
panel.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
panel.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse') closeFile()});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.survey-pin,.place-glass')) closeFile()});
document.addEventListener('focusin',e=>{if(activePin && !map.contains(e.target)) closeFile()});
document.addEventListener('keydown',e=>{if(e.key==='Escape') closeFile()});
new ResizeObserver(positionFile).observe(map);
window.addEventListener('scroll', ()=>{
  if(!activePin)return;
  if(!desktopFiles.matches)closeFile();
  else positionFile();
}, {passive:true});
window.addEventListener('resize', positionFile);
const terms=[
  ['管理局','BUREAU',bureauText],
  ['配對中心','MATCHING CENTER',matchingText],
  ['哨兵','SENTINEL','哨兵的感官遠比常人敏銳。即使在日常生活中，他們也很難隔絕四面八方湧來的細碎訊息。長期承受感官壓力，容易使他們情緒劇烈起伏，也更容易罹患某些特殊疾病。'],
  ['嚮導','GUIDE','嚮導擁有超常的共情能力，能感知並影響他人的情緒，讓哨兵平靜下來。這份敏銳也讓他們容易受他人情緒牽動。極少數強大的嚮導甚至能藉由情感共鳴，對其他哨兵或嚮導發動精神攻擊。'],
  ['精神體','SPIRIT ANIMAL','每一位哨兵與嚮導都有自己的精神體。牠是主人精神力的延伸，反映著主人的情緒、身體狀況與意志。有些人會替牠取名，有些人則習慣與無名的牠相伴。'],
  ['精神圖景','MENTAL LANDSCAPE','精神力投射在精神空間裡，形成每個人獨有的景象。主人身心健康時，圖景完整而穩定。隨著主人日漸虛弱，圖景也會逐漸殘破。'],
  ['精神疏導','GUIDANCE','哨兵精神過載時，可能進入近似發情的狀態，需要親密接觸才能緩解。嚮導主要透過肢體接觸平復哨兵的精神波動，性行為也是常見的疏導方式之一。雙方身體越契合、接觸越親密，疏導效果通常越好。'],
  ['變異獸','MUTANT','從獸形到人形，變異獸的外貌千差萬別。牠們極具攻擊性，一旦闖入市區，往往造成市民傷亡，街道與建築也可能遭到嚴重破壞。由於變異獸形態繁多，無法逐一記錄，這裡僅展示幾種代表性形態。']
];
const termScenes = {
  管理局:placePhotos['管理局大樓'], 配對中心:placePhotos['配對中心'],
  哨兵:'sentinel', 嚮導:'guide', 精神體:'spirit-animals', 精神圖景:'mental-landscape',
  精神疏導:'guidance'
};
const entries = $('#lexicon .entries');
for(const [name,en,definition] of terms){
  const row=document.createElement('article');
  row.className='entry';
  if(name==='精神疏導')row.id='guidance';
  row.innerHTML='<div class="entry-photo"><img loading="lazy" alt=""></div><div class="entry-copy"><small lang="en"></small><h3></h3><p></p></div>';
  if(name!=='變異獸')row.querySelector('img').src='art/'+termScenes[name]+'.webp';
  row.querySelector('small').textContent=en;
  row.querySelector('h3').textContent=name;
  row.querySelector('p').textContent=definition;
  entries.append(row);
  if(name==='變異獸')row.id='mutants';
}

function installSignalInterference() {
  const layer = document.createElement('div');
  layer.className = 'signal-layer';
  layer.setAttribute('aria-hidden', 'true');
  visual.after(layer);
  // Match the scene's crop, including its overscan.
  layer.classList.add('visual');
  const strip = new Image();
  strip.alt = '';
  const grain = document.createElement('canvas');
  layer.append(strip, grain);
  const ctx = grain.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let pending, visible = true;
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  function schedule() {
    clearTimeout(pending);
    layer.hidden = true;
    if (visible && !document.hidden && !motion.matches && ctx) {
      pending = setTimeout(() => burst(Math.ceil(random(1, 4))), random(800, 2600));
    }
  }
  function burst(frames) {
    layer.hidden = false;
    const width = grain.width = Math.min(710, Math.ceil(visual.clientWidth / 2));
    const height = grain.height = Math.max(1, Math.round(width * visual.clientHeight / visual.clientWidth));
    const y = Math.floor(random(0, height * .88));
    const depth = Math.max(3, Math.floor(random(.015, .095) * height));
    strip.src = visual.children[current].src;
    strip.style.clipPath = 'inset(' + y / height * 100 + '% 0 ' + (1 - (y + depth) / height) * 100 + '% 0)';
    strip.style.transform = 'translateX(' + random(-2, 2) + '%)';
    strip.style.filter = 'blur(' + random(.7, 1.9) + 'px) contrast(1.3)';
    const pixels = ctx.createImageData(width, depth);
    for (let row = 0; row < depth; row++) {
      const gain = random(.15, 1);
      for (let x = 0; x < width; x++) {
        const offset = 4 * (row * width + x);
        const value = Math.random() * 200;
        pixels.data.set([value * .9, value, value * .92, random(0, 170) * gain], offset);
      }
    }
    ctx.putImageData(pixels, 0, y);
    pending = setTimeout(frames > 1 ? () => burst(frames - 1) : schedule, random(38, 95));
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(visual);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  schedule();
}
installSignalInterference();

function animateSignalMeter(meter) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let timer;
  function sample() {
    const dropout = Math.random() < .12;
    const level = dropout ? .06 : .2 + Math.random() * .8;
    meter.style.clipPath = 'inset(0 ' + (100 - level * 100) + '% 0 0)';
    meter.style.opacity = dropout ? '.16' : String(.65 + level * .35);
    timer = setTimeout(sample, dropout ? 140 : 210 + Math.random() * 560);
  }
  function sync() {
    clearTimeout(timer);
    meter.style.removeProperty('clip-path');
    meter.style.removeProperty('opacity');
    if (inView && !document.hidden && !motion.matches) sample();
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(meter);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
}
animateSignalMeter(document.querySelector('.cover-ticks'));

function revealAtlasSections() {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const section = entry.target.closest('.entry,section');
      const ratio = entry.intersectionRatio;
      if (ratio >= .12) section.classList.add('arrived');
      if (ratio < .06) {
        section.classList.remove('arrived');
        if (section.id === 'atlas') closeFile();
      }
    }
  }, {threshold:[0,.06,.12]});
  for (const surface of document.querySelectorAll('#atlas .survey, #lexicon .entry')) {
    surface.closest('.entry,section').classList.add('split-reveal');
    observer.observe(surface);
  }
}
revealAtlasSections();

const navTrigger = document.querySelector('.nav-trigger');
const primaryNav = document.querySelector('#primary-nav');
function setNavOpen(open) {
  navTrigger.setAttribute('aria-expanded', String(open));
  navTrigger.setAttribute('aria-label', window.archiveTranslate(open ? '關閉導覽選單' : '開啟導覽選單'));
}
navTrigger.addEventListener('click', () => setNavOpen(navTrigger.getAttribute('aria-expanded') !== 'true'));
primaryNav.addEventListener('click', e => { if(e.target.closest('a')) setNavOpen(false); });
document.addEventListener('pointerdown', event => {
  if (!primaryNav.contains(event.target) && !navTrigger.contains(event.target)) setNavOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navTrigger.getAttribute('aria-expanded') === 'true') {
    setNavOpen(false);
    navTrigger.focus();
  }
});
portraitCover.addEventListener('change', () => setNavOpen(false));

document.addEventListener('archive-language',()=>{if(activePin) closeFile()});
