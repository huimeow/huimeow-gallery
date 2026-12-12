// Coordinates are metres on the projection table. Y is always elevation.
(() => {
  const table = document.querySelector('#map');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:6px';
  table.prepend(canvas);
  let ctx = canvas.getContext('2d');
  if (!ctx) return;

  let yaw=0, frame=0, drag=null;
  const rose=table.querySelector('.map-rose');
  const controls=document.createElement('div');
  controls.className='atlas-orbit';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','地圖觀賞方位');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false, idleFrame=0, resumeTimer=0, previousTime=0;
  function rotateIdle(now){
    const elapsed=now-previousTime;
    if(elapsed>=1000/30){
      previousTime=now;
      yaw=(yaw+Math.min(elapsed,100)*2*Math.PI/150000)%(2*Math.PI);
      draw();
    }
    idleFrame=requestAnimationFrame(rotateIdle);
  }
  function scheduleOrbit(delay=0){
    cancelAnimationFrame(idleFrame);
    clearTimeout(resumeTimer);
    if(!visible || document.hidden || reducedMotion.matches || drag?.started ||
       table.querySelector('.survey-pin[aria-pressed="true"]'))return;
    if(delay){
      resumeTimer=setTimeout(()=>scheduleOrbit(),delay);
      return;
    }
    previousTime=performance.now();
    idleFrame=requestAnimationFrame(rotateIdle);
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)draw();
    scheduleOrbit(600);
  }).observe(table);
  document.addEventListener('visibilitychange',()=>scheduleOrbit(600));
  reducedMotion.addEventListener('change',()=>scheduleOrbit());
  function turn(delta){
    scheduleOrbit(3000);
    yaw=(yaw+delta)%(2*Math.PI);
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});
  }
  for(const [symbol,label,step] of [['↶','向左旋轉',-1],['N','恢復北向',0],['↷','向右旋轉',1]]){
    const b=document.createElement('button');
    b.type='button';b.textContent=symbol;b.title=label;b.setAttribute('aria-label',label);
    b.addEventListener('click',()=>turn(step?step*Math.PI/12:-yaw));
    controls.append(b);
  }
  table.append(controls);
  table.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || e.target.closest('button,.place-glass'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,started:false};
  });
  table.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!drag.started){
      const touch=e.pointerType!=='mouse', dy=Math.abs(e.clientY-drag.y);
      if(dy>=7 && dy>=Math.abs(dx)*.7){drag=null;return;}
      if(Math.abs(dx)<(touch?16:5) || Math.abs(dx)<dy*(touch?1.6:1))return;
      drag.started=true;table.setPointerCapture(e.pointerId);table.classList.add('orbiting');
    }
    drag.x=e.clientX;turn(dx*2*Math.PI/Math.max(440,table.clientWidth));
  });
  function endDrag(e){
    if(!drag || e.pointerId!==drag.id)return;
    const moved=drag.started;
    drag=null;
    table.classList.remove('orbiting');
    if(moved)scheduleOrbit(e.type==='pointercancel'?0:1200);
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])table.addEventListener(event,endDrag);
  table.addEventListener('pointerleave',e=>{if(!drag?.started)endDrag(e);});
  let animation;
  function draw() {
    cancelAnimationFrame(animation);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    if(canvas.width!==Math.round(w*ratio))canvas.width=Math.round(w*ratio);
    if(canvas.height!==Math.round(h*ratio))canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const narrow = w/h < 1.5;
    const rx = narrow ? 6 : 8.6, rz = narrow ? 8 : 6;
    const tilt = narrow ? .79 : .60, s = Math.sin(tilt), c = Math.cos(tilt);
    const distance = narrow ? 36 : 40;
    // Asymmetric frontier with a western spur, northern saddle and southeast basin.
    const corners=[[-1.3,-.91],[-1.17,-1.02],[-.9,-.96],[-.68,-.93],[-.44,-.99],[-.2,-.93],[.04,-.75],[.19,-.69],[.32,-.89],[.52,-.98],[.66,-.85],[.83,-.86],[.79,-.61],[.94,-.42],[1.09,-.3],[.98,-.12],[.92,.04],[1.05,.19],[1.22,.37],[1.16,.62],[1.23,.79],[1.16,.98],[.98,.85],[.82,.88],[.65,.69],[.48,.83],[.25,.85],[.12,.94],[-.05,.83],[-.21,.89],[-.31,.73],[-.52,.84],[-.58,.67],[-.88,.64],[-.81,.45],[-.88,.26],[-.84,.03],[-.92,-.19],[-.95,-.43],[-1.08,-.54],[-1.24,-.62]];
    const outline=[];
    const edgeStarts=[];
    corners.forEach(([x,z],i)=>{
      edgeStarts.push(outline.length);
      const [ex,ez]=corners[(i+1)%corners.length],dx=ex-x,dz=ez-z;
      const steps=Math.ceil(Math.hypot(dx,dz)*75);
      for(let k=0;k<steps;k++){
        const t=k/steps,phase=i*3.74+t*12;
        const bend=Math.sin(Math.PI*t)*(.09*Math.sin(phase)+.035*Math.sin(phase*2.9)+.018*Math.cos(phase*6.3));
        // Widen the two unknown territories, tapering to zero at their shared junctions.
        const east=i>=13 && i<19, west=i>=33 && i<38;
        const progress=east?(i+t-13)/6:west?(i+t-33)/5:0;
        const extension=(east ? .34 : west ? -.36 : 0)*Math.sin(Math.PI*progress)**2;
        outline.push([(x+dx*t-dz*bend+extension)*rx,0,(z+dz*t+dx*bend)*rz]);
      }
    });
    const cy=Math.cos(yaw),sy=Math.sin(yaw);
    const depthAxis=(x,z)=>z*cy-x*sy;
    rose.style.transform='rotate('+Math.atan2(-sy,s*cy)+'rad)';
    // Give the populated interior more ground area while reserving the outermost
    // frontier's turning clearance. Remap the model before camera projection.
    const reach=Math.max(...outline.map(([x,y,z])=>Math.hypot(x,z)));
    function groundScale(x,z){
      const fraction=Math.min(1,Math.hypot(x,z)/reach);
      if(narrow){
        const radial=2.18*fraction;
        return radial ? Math.tanh(radial)/(fraction*Math.tanh(2.18)) : 2.18/Math.tanh(2.18);
      }
      return 1+.49*(1-fraction*fraction);
    }
    function camera([x,y,z]) {
      const scale=groundScale(x,z);
      x*=scale;z*=scale;
      const forward=depthAxis(x,z),depth=distance-y*s-forward*c;
      return [(x*cy+z*sy)/depth,(forward*s-y*c)/depth];
    }
    // Full-orbit silhouette bounds depend on the model and viewport, never on yaw.
    const envelope=[...outline,...outline.map(([x,y,z])=>[x,-.39,z]),[0,3.8,0],[-rx*.66,1.8,-rz*.78]];
    let halfWidth=0,low=Infinity,high=-Infinity;
    for(const [x,y,z] of envelope){
      const radius=Math.hypot(x,z)*groundScale(x,z), d=distance-y*s;
      halfWidth=Math.max(halfWidth,radius/Math.sqrt(d*d-(radius*c)**2));
      low=Math.min(low,(-radius*s-y*c)/(d+radius*c));
      high=Math.max(high,(radius*s-y*c)/(d-radius*c));
    }
    const focal=Math.min(w*.488/halfWidth,h*.95/(high-low));
    function project(point) {
      const [x,y]=camera(point);
      return [w*.5+focal*x,h*.5+focal*(y-(low+high)/2)];
    }
    const footprints=new Map();
    let modelBox=null;
    function path(points, color, width=.7, fill=null, closed=false) {
      ctx.beginPath();
      points.map(project).forEach(([x,y],i)=>{
        if(modelBox){
          modelBox.left=Math.min(modelBox.left,x);
          modelBox.right=Math.max(modelBox.right,x);
          modelBox.top=Math.min(modelBox.top,y);
          modelBox.bottom=Math.max(modelBox.bottom,y);
        }
        if(i)ctx.lineTo(x,y);
        else ctx.moveTo(x,y);
      });
      if (closed) ctx.closePath();
      if (fill) {ctx.fillStyle=fill;ctx.fill();}
      if (color) {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
    }
    function ring(x,y,z,a,b,ink,width,fill,start=0,end=Math.PI*2) {
      const pts=Array.from({length:65},(_,i)=>{
        const t=start+(end-start)*i/64;
        return [x+a*Math.cos(t),y,z+b*Math.sin(t)];
      });
      path(pts,ink,width,fill,end-start>=Math.PI*2-.001);
    }
    ctx.clearRect(0,0,w,h);
    const phase=reducedMotion.matches?0:performance.now()/1000;
    ctx.save();
    ctx.translate(w/2,h/2);
    const a=w*.48,b=h*(narrow ? .405 : .465);
    ctx.save();
    ctx.scale(a,b);
    const glow=ctx.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,'#51e8bc48');
    glow.addColorStop(.72,'#358c7228');
    glow.addColorStop(1,'#358c7200');
    ctx.fillStyle=glow;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
    // Broken azimuth graduations sit behind the relief.
    for(let sector=0;sector<12;sector++){
      const start=sector*Math.PI/6+phase*.025;
      ctx.beginPath();
      ctx.ellipse(0,0,a,b,0,start,start+.42);
      ctx.strokeStyle=sector%3?'#88d7b846':'#9be6c88a';
      ctx.lineWidth=sector%3 ? .7 : 1.4;
      ctx.stroke();
    }
    ctx.beginPath();
    for(let k=0;k<180;k++){
      const angle=k*Math.PI/90;
      const x=a*Math.cos(angle),y=b*Math.sin(angle);
      const inner=k%5 ? .98 : .948;
      ctx.moveTo(x*.993,y*.993);
      ctx.lineTo(x*inner,y*inner);
    }
    ctx.strokeStyle='#a0dcc174';
    ctx.lineWidth=.8;
    ctx.stroke();
    ctx.shadowColor='#79ffd6';
    ctx.shadowBlur=6*ratio;
    for(let i=0;i<48;i++){
      const angle=i*2.4+phase*(i%2 ? .07 : -.05);
      const radius=i%6===0?1:.75+.24*Math.sin(i*4);
      ctx.beginPath();
      ctx.arc(a*radius*Math.cos(angle),b*radius*Math.sin(angle),i%6===0?1.8:1,0,Math.PI*2);
      ctx.fillStyle=i%6===0?'#cbffea':'#90eac580';
      ctx.fill();
    }
    ctx.restore();
    path(outline.map(([x,y,z])=>[x,-.13,z]),'#50766a',.8,'#142c25',true);
    ctx.save();ctx.shadowColor='#87e5c6';ctx.shadowBlur=4;
    path(outline,'#ade8d1',1.25,'#102a24',true);ctx.restore();
    ctx.save();
    ctx.clip();
    const groundPoints=points=>points.map(([x,z])=>[x*rx,0,z*rz]);
    const sides=[
      [[-.70,-.32],[-.49,-.37],[-.34,-.33],[-.19,-.39],[.04,-.32],[.23,-.41],[.45,-.34],[.64,-.39]],
      [[.64,-.39],[.72,-.24],[.67,-.08],[.75,.08],[.70,.20],[.66,.35]],
      [[.66,.35],[.49,.32],[.33,.42],[.10,.36],[-.10,.44],[-.23,.37],[-.42,.40],[-.64,.33]],
      [[-.64,.33],[-.73,.20],[-.68,.08],[-.75,-.07],[-.69,-.18],[-.70,-.32]]
    ].map(groundPoints);
    const joints=[38,13,19,33];
    const bends=[[[-.82,-.37]],[ [.76,-.46],[.84,-.40] ],[[.83,.38],[.94,.49]], [[-.73,.45],[-.82,.5]]];
    const seams=joints.map((v,i)=>[sides[i][0],...groundPoints(bends[i]),outline[edgeStarts[v]]]);
    const center=sides.flat();
    const regions=sides.map((side,i)=>{
      const next=(i+1)%4, from=edgeStarts[joints[i]],to=edgeStarts[joints[next]];
      const coast=from>to?outline.slice(from).concat(outline.slice(0,to+1)):outline.slice(from,to+1);
      return [...seams[i],...coast,...seams[next].slice().reverse(),...side.slice().reverse()];
    });
    const palette=['#385a57','#1a3531','#28382b','#172f2b','#102d2a'];
    const marks=['#b0cec3','#7e9586','#989877','#668a78'];
    let grain=1729;
    const noise=()=>((grain=(Math.imul(grain,1664525)+1013904223)>>>0)/4294967296);
    [...regions,center].forEach((region,i)=>{
      ctx.save();
      path(region,null,0,palette[i],true);ctx.clip();
      if(i===4){
        // Main avenues follow the city, with short connecting streets around the towers.
        for(const avenue of [
          [[-.75,-.23],[-.35,-.21],[-.1,-.13],[.26,-.16],[.7,-.25]],
          [[-.73,.22],[-.36,.17],[.02,.20],[.29,.13],[.72,.19]],
          [[-.23,-.4],[-.2,-.12],[-.22,.11],[-.18,.43]],
          [[.21,-.42],[.17,-.18],[.21,.12],[.18,.4]]]){
          const pts=groundPoints(avenue);path(pts,'#132c27',3.2);path(pts,'#83a697',.7);
        }
      }else{
        const xs=region.map(v=>v[0]),zs=region.map(v=>v[2]);
        const x0=Math.min(...xs),z0=Math.min(...zs),dx=Math.max(...xs)-x0,dz=Math.max(...zs)-z0;
        ctx.beginPath();
        for(let k=0;k<170;k++){
          const x=x0+dx*noise(),z=z0+dz*noise(),l=.13+noise()*.62;
          const shape=[
            [[0,0],[.36,-.10],[.70,-.09],[1,-.19]],
            [[0,0],[.29,.11],[.46,-.02],[.72,.06]],
            [[0,0],[.20,-.07],[.31,-.04]],
            [[0,0],[.20,-.21],[.42,-.24],[.64,-.40]]
          ][i];
          for(let j=0;j<shape.length;j++){
            const [u,v]=shape[j], [px,py]=project([x+u*l,0,z+v*l]);
            if(j)ctx.lineTo(px,py);else ctx.moveTo(px,py);
          }
        }
        ctx.strokeStyle=marks[i];ctx.lineWidth=i===0?.85:.66;ctx.stroke();
      }
      ctx.restore();
    });
    for(const seam of [...sides,...seams]){
      path(seam,'#102923',2.8);path(seam,'#b8d6bc',1.05);
    }
    ctx.restore();
    ctx.save();
    ctx.shadowBlur=6*ratio;
    ctx.shadowColor='#5de7c8';
    path(outline,'#b0ead2',1.15,null,true);
    for(let i=0;i<3;i++){
      const head=Math.floor((phase/18+i/3)*outline.length);
      const trail=Array.from({length:36},(_,k)=>outline[(head+k)%outline.length]);
      path(trail,'#e5fff3',1.9);
    }
    ctx.restore();
    for(const drop of [.23,.39]){
      path(outline.map(([x,y,z])=>[x,-drop,z]),'#78ddbf55',.65,null,true);
    }
    let owner='';
    const objects=[];
    let seed=2126;
    const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    // Footprints are rotated in plan. Their vertical edges all follow world Y.
    function building(x,z,a,b,height,hero=false,round=false,base=0){
      objects.push({x,z,owner,paint(){
        const n=round?12:4;
        function level(y,scale=1){
          return Array.from({length:n},(_,i)=>{
            const angle=i*Math.PI*2/n+Math.PI/4+.22;
            const u=round?Math.cos(angle)*a:([1,-1,-1,1][i])*a;
            const v=round?Math.sin(angle)*b:([1,1,-1,-1][i])*b;
            return [x+scale*(u*.978-v*.208),y,z+scale*(u*.208+v*.978)];
          });
        }
        const top=level(base+height), foot=level(base);
        const edge=hero?'#d8fff5':'#87c9bb';
        const [cx,roofY]=project([x,base+height,z]);
        const floorY=project([x,base,z])[1];
        const glass=ctx.createLinearGradient(cx,roofY,cx,floorY);
        glass.addColorStop(0,hero?'#57e2c686':'#358c7e95');
        glass.addColorStop(.36,'#103a38c9');
        glass.addColorStop(1,hero?'#24695f95':'#102f2db5');
        const faces=foot.map((p,i)=>({i,d:depthAxis(p[0]+foot[(i+1)%n][0],p[2]+foot[(i+1)%n][2])})).sort((p,q)=>p.d-q.d);
        for(const {i} of faces){
          const j=(i+1)%n;
          path([foot[i],foot[j],top[j],top[i]],edge,.65,i%2?'#0a3433aa':glass,true);
          const floors=Math.max(2,Math.round(height/.14));
          for(let k=1;k<floors;k++){
            const y=base+height*k/floors;
            path([[foot[i][0],y,foot[i][2]],[foot[j][0],y,foot[j][2]]],hero?'#8edccaad':'#78b8a778',.43);
          }
          for(let k=1;k<(hero?5:3);k++){
            const t=k/(hero?5:3), xx=foot[i][0]*(1-t)+foot[j][0]*t,zz=foot[i][2]*(1-t)+foot[j][2]*t;
            path([[xx,base,zz],[xx,base+height,zz]],'#74a99e',.46);
          }
        }
        ctx.save();
        if(hero){
          ctx.shadowColor='#67ffdd';
          ctx.shadowBlur=5*ratio;
          for(let k=0;k<n;k+=round?3:1)path([foot[k],top[k]],'#adffedab',.92);
        }
        path(top,edge,hero?1.32:.84,hero?'#409e90a3':'#285a52be',true);
        ctx.restore();
        if(hero && height>1.8){
          const roof=base+height;
          path([[x,roof,z],[x,roof+.46,z]],'#caffee',.9);
          ring(x,roof+.46,z,.055,.055,'#dcfff8',1,'#baffee');
        }
        path(level(base+height,.78),'#8abcb3',.55,null,true);
      }});
    }
    const loc={};
    function anchor(name,x,y,z){loc[name]=[x,y,z];}
    for(let row=-2;row<=2;row++)for(let col=-5;col<=5;col++){
      if(Math.abs(col)<2 || Math.abs(col)===3 && row===0)continue;
      const x=col*rx*.113,z=row*rz*.12;
      building(x,z,.18+rand()*.12,.17+rand()*.11,.23+rand()*.86);
    }
    // Utility plants, annexes and stepped perimeter offices frame the central district.
    for(const side of [-1,1])for(let row=-3;row<=2;row++){
      const x=side*(.71+rand()*.04)*rx,z=row*.112*rz;
      const H=.28+rand()*.47;
      building(x,z,.25,.19,H,false,row%3===0);
      building(x,z,.14,.12,.13,false,row%3===0,H);
    }
    for(const side of [-1,1])for(let k=0;k<4;k++){
      const x=side*(.15+k*.13)*rx,z=-rz*.36;
      building(x,z,.22,.18,.44+rand()*.54);
    }
    for(const [x,z,a,b,H,cyl] of [[-.9,-.7,.34,.32,2.3,1],[.92,-.42,.36,.34,1.97,0],[0,0,.46,.4,2.72,0],[-.9,.65,.32,.3,1.42,0],[.83,.88,.29,.25,1.18,1]]){
      owner=x===0?'管理局大樓':'';
      building(x,z,a,b,H,true,cyl);
      building(x,z,a*.68,b*.68,.26,true,cyl,H);
    }
    anchor('管理局大樓',0,3.12,0);
    const px=-rx*.39, dx=rx*.4;
    owner='配對中心';
    building(px,.4,.53,.43,1.05,true,true);
    building(px,.4,.34,.31,.22,true,true,1.05);
    anchor('配對中心',px,1.55,.4);
    owner='哨兵嚮導宿舍';
    building(dx,1,.62,.31,.86,true);
    building(dx,1,.28,.23,.17,true,false,.86);
    owner='';
    anchor('哨兵嚮導宿舍',dx,1.23,1);
    function tent(x,z,size,height,snow){
      objects.push({x,z,owner,paint(){
        const a=[x-size,0,z+size],b=[x+size,0,z+size],d=[x-size,0,z-size],p=[x,height,z+size],q=[x,height,z-size];
        const rear=[x+size,0,z-size];
        const faces=[[[d,q,p,a],snow?'#527269':'#284a3e'],[[q,rear,b,p],snow?'#77978b':'#446656'],[[a,p,b],snow?'#3d635c':'#203e34'],[[rear,q,d],snow?'#46685f':'#294838']];
        const depth=face=>face[0].reduce((sum,v)=>sum+depthAxis(v[0],v[2]),0)/face[0].length;
        faces.sort((u,v)=>depth(u)-depth(v)).forEach(([points,tone])=>path(points,'#9eb9ab',.75,tone,true));
      }});
    }
    for(let i=0;i<12;i++)tent((i-5.5)*rx*.126, -rz*(.53+.17*rand()),.35+rand()*.33,.48+rand()*.72,true);
    owner='？案？？部';
    building(-rx*.32,-rz*.44,.43,.32,.58,true);
    anchor('？案？？部',-rx*.32,.97,-rz*.44);
    owner='城南邊境軍區';
    for(let i=0;i<6;i++)tent(-rx*.32+(i%3-1)*.72,rz*.55+Math.floor(i/3)*.78,.31,.49,false);
    anchor('城南邊境軍區',-rx*.32,.85,rz*.58);
    function nest(x,z,r){
      objects.push({x,z,owner,paint(){
        ring(x,0,z,r,r*.8,'#9bb8a3',1,'#061311');
        for(let i=0;i<20;i++){
          const t=i*Math.PI/10,xx=x+r*Math.cos(t),zz=z+r*.8*Math.sin(t);
          path([[xx-.09,0,zz],[xx,.23+.2*Math.sin(i*2)**2,zz],[xx+.09,0,zz]],'#a9bd9b',.6,'#436256',true);
        }
      }});
    }
    owner='大型變異獸巢';
    nest(rx*.32,-rz*.52,.64);anchor('大型變異獸巢',rx*.32,.8,-rz*.52);
    owner='密集變異獸巢穴';
    for(let i=0;i<3;i++)nest(rx*.33+(i-1)*.72,rz*.58+(i%2)*.5,.38);
    anchor('密集變異獸巢穴',rx*.33,.65,rz*.63);
    anchor('西側未知區域',-rx*.99,.12,0);anchor('東側未知區域',rx*1.00,.12,0);
    const selected=table.querySelector('.survey-pin[aria-pressed="true"]')?.dataset.location;
    for(const [name,[x,y,z]] of Object.entries(loc)){
      if(name.includes('未知'))continue;
      const active=name===selected;
      const radius=active ? .78 : .58;
      ring(x,.02,z,radius,radius,active?'#bcffed':'#8adfc49a',active?1.3:.7);
      if(active)ring(x,.04,z,1,1,'#7fffd599',.85);
    }
    const target=ctx, layers=[];
    let previous=null;
    // Cache depth-ordered runs so hover frames only composite bitmaps.
    for(const object of objects.sort((a,b)=>depthAxis(a.x,a.z)*groundScale(a.x,a.z)-depthAxis(b.x,b.z)*groundScale(b.x,b.z))){
      modelBox=null;
      if(object.owner){
        if(!footprints.has(object.owner)){
          footprints.set(object.owner,{left:w,right:0,top:h,bottom:0});
        }
        modelBox=footprints.get(object.owner);
      }
      const raised=Boolean(selected && object.owner===selected);
      if(!selected){object.paint();continue;}
      if(raised!==previous){
        const layer=document.createElement('canvas');
        layer.width=canvas.width;layer.height=canvas.height;
        ctx=layer.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);
        layers.push({layer,raised});previous=raised;
      }
      object.paint();
    }
    ctx=target;
    if(selected){
    const ground=document.createElement('canvas');
    ground.width=canvas.width;ground.height=canvas.height;
    ground.getContext('2d').drawImage(canvas,0,0);
    const started=performance.now();
    function composite(now){
      const t=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(now-started)/240);
      const lift=selected?(1-(1-t)**3)*Math.min(9,h*.017):0;
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(ground,0,0,w,h);
      for(const {layer,raised} of layers){
        ctx.save();
        if(raised){ctx.shadowColor='#9af5db';ctx.shadowBlur=lift*.95;}
        ctx.drawImage(layer,0,raised?-lift:0,w,h);
        ctx.restore();
      }
      if(selected && t<1)animation=requestAnimationFrame(composite);
    }
    composite(started);
    }
    table.querySelectorAll('[data-location]').forEach(pin=>{
      const box=footprints.get(pin.dataset.location);
      if(box)pin.modelBounds={left:box.left/w,right:box.right/w,top:(box.top-12)/h,bottom:box.bottom/h};
      const [x,y]=project(loc[pin.dataset.location]);
      pin.style.setProperty('left',100*x/w+'%','important');
      pin.style.setProperty('top',100*y/h+'%','important');
    });
    positionFile();
  }
  new MutationObserver(()=>{
    scheduleOrbit(250);
    draw();
  }).observe(table,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
  new ResizeObserver(()=>{if(visible)draw()}).observe(canvas);
})();
