(() => {
  const row = document.getElementById('mutants');
  const originals = ['長耳・背甲','棘甲・長尾','雙翼・鉤喙','白鬃・巨爪','鱗甲・雙蹄','長髮・多肢','骨面・長爪','雙角・厚甲','狼形・鱗甲','貓形・背棘','白狐・鱗尾'];
  let forms=originals;
  document.addEventListener('archive-language',()=>{
    forms=originals.map(window.archiveTranslate);
    if(current>=0){
      panel.querySelector('span').textContent=forms[current];
      wheel.setAttribute('aria-valuetext',forms[current]);
    }
  });
  row.querySelector('.entry-photo').remove();
  row.insertAdjacentHTML('beforeend', `
    <div class="emitter" tabindex="0" role="slider" aria-label="拖曳切換變異獸" aria-valuemin="1" aria-valuemax="11">
      <i class="sweep"></i>
    </div>
    <div class="reading">
      <small>檔案登錄</small>
      <strong></strong><span></span>
    </div>`);
  const wheel=row.querySelector('.emitter');

  const panel = row.querySelector('.reading');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const items=forms.map((form,index)=>{
    const slot=document.createElement('div');
    slot.className='specimen-slot';
    slot.setAttribute('aria-hidden','true');
    slot.innerHTML='<div class="orbit-bed"></div><div class="apparition"></div>';
    wheel.append(slot);
    return {slot,index};
  });
  function load(item){
    if(item.loading)return;
    item.loading=true;
    const image=new Image();
    image.onload=()=>{
      item.slot.querySelector('.apparition').append(image);
      item.slot.classList.add('decoded');
    };
    image.onerror=()=>{item.loading=false};
    image.decoding='async';image.alt='';image.src='art/holo-'+(item.index+1)+'.webp';
  }
  const count=items.length;
  const wrap=n=>((n%count)+count)%count;
  let position=0, current=-1, drag=null, motion=null, frame=0;
  const playing=!reduced.matches;
  let visible=false, elapsed=0, last=0;
  const hold=2320;
  function render(){
    const index=wrap(Math.round(position));
    if(index!==current){
      current=index;
      panel.querySelector('strong').textContent='MB–'+String(index+1).padStart(3,'0');
      panel.querySelector('span').textContent=forms[index];
      wheel.setAttribute('aria-valuenow',index+1);
      wheel.setAttribute('aria-valuetext',forms[index]);
    }
    for(const item of items){
      const offset=wrap(item.index-position+count/2)-count/2;
      const distance=Math.abs(offset);
      if(distance<1.5)load(item);
      const slot=item.slot;
      slot.hidden=item.index!==index;
      if(slot.hidden)continue;
      const angle=offset*Math.PI;
      const depth=1-Math.cos(angle);
      const scale=1-depth*.46;
      const shift=Math.sin(angle)*53;
      slot.style.transform=`perspective(950px) translate(${shift}%,${-depth*16}%) rotateY(${-offset*100}deg) scale(${scale})`;
      slot.style.opacity=Math.max(0,1-(distance*2)**2);
    }
  }
  function tick(now){
    frame=0;
    const dt=Math.min(80,now-last);
    last=now;
    if(motion){
      motion.time+=dt;
      const t=reduced.matches?1:Math.min(1,motion.time/motion.duration);
      position=motion.from+(motion.to-motion.from)*t*t*(3-2*t);
      if(t===1){position=wrap(motion.to);motion=null;}
      render();
    }else if(items[current].slot.classList.contains('decoded')){
      elapsed+=dt;
      if(elapsed>=hold){
        elapsed=0;
        motion={from:position,to:position+1,time:0,duration:680};
      }
    }
    if(motion||playing)frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    const active=visible&&!document.hidden&&!drag;
    row.classList.toggle('running',active&&playing);
    if(active&&(motion||playing)){
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function settle(to){
    elapsed=0;
    motion={from:position,to,time:0,duration:400};
    sync();
  }
  wheel.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    wheel.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:event.clientX,start:position,step:wheel.clientWidth*.36};
    motion=null;
    elapsed=0;
    sync();
  });
  wheel.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    position=drag.start+(drag.x-event.clientX)/drag.step;
    render();
  });
  function release(event){
    if(drag?.id!==event.pointerId)return;
    let target=Math.round(position);
    if(event.type==='pointerup'&&Math.abs(event.clientX-drag.x)<5){
      const box=wheel.getBoundingClientRect();
      const x=(event.clientX-box.left)/box.width;
      if(x<.27)target--;
      if(x>.73)target++;
    }
    drag=null;
    settle(target);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])wheel.addEventListener(type,release);
  wheel.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    settle(Math.round(position)+(event.key==='ArrowRight'?1:-1));
  });
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)render();
    sync();
  }).observe(row);
})();
