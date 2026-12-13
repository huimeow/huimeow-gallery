(()=>{
 const menu=document.querySelector('.lex-nav'),toggle=menu.querySelector('button'),list=menu.lastElementChild;
 const open=on=>{list.hidden=!on;toggle.setAttribute('aria-expanded',String(on))};
 const rows=[...document.querySelectorAll('#lexicon .entry')];
 const links=rows.map(row=>{
   row.id ||= row.querySelector('small').textContent.toLowerCase().replaceAll(' ','-');
   const a=document.createElement('a');
   a.href='#'+row.id;a.textContent=row.querySelector('h3').textContent;list.append(a);return a;
 });
 toggle.onclick=()=>open(list.hidden);
 document.addEventListener('click',e=>{if(!menu.contains(e.target)||e.target.closest('a'))open(false)});
 menu.onkeydown=e=>{if(e.key==='Escape'&&!list.hidden){e.stopPropagation();open(false);toggle.focus()}};
 const observer=new IntersectionObserver(changes=>{
   for(const change of changes){
     const a=links[rows.indexOf(change.target)];
     if(change.isIntersecting)a.setAttribute('aria-current','location');
     else a.removeAttribute('aria-current');
   }
 },{rootMargin:'-49% 0px -49% 0px'});
 rows.forEach(row=>observer.observe(row));
 // Each slot accepts { portrait, animalPhoto, name, gender, age, type, code, spirit, notes, platforms:[{label,url}] }
 const units=[
   ['本部','HQ',[
     {portrait:'art/yilan.webp',animalPhoto:'art/fox.webp',name:'諏翊嵐',code:'S-07',gender:'男性',age:25,type:'哨兵',spirit:'白狐',notes:'管理局瘋狗X他的第15任嚮導',platforms:[{label:'其他平台-諏翊嵐'}]},
     {portrait:'art/linyuan.webp',animalPhoto:'art/samoyed.webp',name:'白霖棩',code:'Z-21',gender:'男性',age:33,type:'嚮導',spirit:'薩摩耶',notes:'新訓時期的溫柔教官X他如今的負責哨兵',platforms:[{label:'其他平台-白霖棩'}]}
   ]],
   ['城南軍區','S',[
     {portrait:'art/zhongxun.webp',animalPhoto:'art/ferret.webp',name:'韓仲薰',code:'Z-37',gender:'男性',age:29,type:'嚮導',spirit:'雪貂(菲菲)',notes:'城南第三小隊的隨隊軍醫',platforms:[{label:'鴨答鴨答-韓仲薰',url:'https://caveduck.io/zh-hant/share/characters/bafff4bb-e91a-4891-aa3e-6551c075db5b?rc=pVxn18Yns0&_share_hash='}]},
     {"portrait":"art/luye.webp","animalPhoto":"art/lion.webp","name":"陸曄","code":"S-26","gender":"男性","age":34,"type":"哨兵","spirit":"雄獅(太陽)","notes":"城南第三小隊隊長","platforms":[{"label":"鴨答鴨答-韓仲薰","url":"https://caveduck.io/zh-hant/share/characters/bafff4bb-e91a-4891-aa3e-6551c075db5b?rc=pVxn18Yns0&_share_hash="}]},
     {"portrait":"art/yuan.webp","animalPhoto":"art/eagle.webp","name":"張渝桉","code":"S-82","gender":"男性","age":25,"type":"哨兵","spirit":"老鷹(塔希)","notes":"城南第三小隊偵查兵","platforms":[{"label":"鴨答鴨答-韓仲薰","url":"https://caveduck.io/zh-hant/share/characters/bafff4bb-e91a-4891-aa3e-6551c075db5b?rc=pVxn18Yns0&_share_hash="}]},
     {"portrait":"art/qiuming.webp","animalPhoto":"art/cobra.webp","name":"邱瞑","code":"S-64","gender":"男性","age":26,"type":"哨兵","spirit":"眼鏡蛇(少爺)","notes":"城南第三小隊參謀","platforms":[{"label":"鴨答鴨答-韓仲薰","url":"https://caveduck.io/zh-hant/share/characters/bafff4bb-e91a-4891-aa3e-6551c075db5b?rc=pVxn18Yns0&_share_hash="}]}
   ]],
   ['？案？？部','N',[{},{},{},{},{},{}]]
 ];
 const staff=document.querySelector('#staff');
 for(const [title,id,slots] of units){
   const group=document.createElement('div');group.className='unit unit-'+id;
   group.innerHTML='<h3>'+title+'</h3><div class="badges"></div>';staff.append(group);
   slots.forEach((p,i)=>{
     const card=document.createElement('article');card.className='badge';
     if(id==='N'){
       card.className='sealed-pass';
       card.style.setProperty('--angle',(i-2.5)*14+'deg');
       card.innerHTML='<span>？</span><b>？</b><span>？？？？？</span>';
       card.setAttribute('aria-label','未公開識別證');
       group.lastChild.append(card);
       return;
     }
     const flip=document.createElement('div');
     flip.className='pass';
     flip.innerHTML='<span class="strap" aria-hidden="true"><i></i></span><span class="turn"></span>';
     const turn=flip.lastElementChild;
     for(const back of [false,true]){
       const face=document.createElement('span');
       face.className='pass-face '+(back?'reverse':'front');
       face.innerHTML=`
         <span class="pass-brand">管理局<small>BUREAU ARCHIVES</small></span>
         <span class="slot"></span>
         <span class="seal"></span>
         <span class="rail"><b>${back?'SPIRIT':'BUREAU'}</b><span>${title}</span></span>
         <span class="pass-photo"></span>
         <span class="pass-name"><b></b><span></span></span>
         <span class="pass-foot"><i aria-hidden="true"></i> <span>${back?'↺　查看本人':'↻　查看精神體'}</span></span>`;
       for(const selector of ['.pass-brand','.seal'])face.querySelector(selector).prepend(document.querySelector('.bureau-brand svg').cloneNode(true));
       const photo=face.querySelector('.pass-photo'),url=back?p.animalPhoto:p.portrait;
       if(url){

         const img=new Image();img.src=url;img.alt=back?p.spirit:'本人照片';img.loading='lazy';img.decoding='async';photo.append(img);
       }else{
         photo.innerHTML='<span class="pending"><b>✧</b>'+(back?p.spirit:'本人照片')+'</span>';
       }
       const name=face.querySelector('.pass-name');
       if(!back&&p.code==='Z-37')name.querySelector('b').dataset.han='1';name.querySelector('b').textContent=(back?p.spirit:p.name)||'—';
       if(back)name.querySelector('span').textContent='精神體  /  SPIRIT ANIMAL';
       else{
         const code=name.querySelector('span');
         code.className='pass-code';code.textContent=p.code||'—';
         code.setAttribute('aria-label','代號 '+code.textContent);
         face.querySelector('.rail').append(code);
       }
       const data=document.createElement('span');data.className='pass-data';
       const fields=back?{platforms:'上架平台'}:{gender:'性別',age:'年齡',type:'分化',notes:'其他標註'};
       for(const [key,label] of Object.entries(fields)){
         const cell=document.createElement('span');cell.className='record-'+key;
         const tag=document.createElement('small');tag.textContent=label;
         if(!back)cell.setAttribute('aria-label',label+' '+(p[key]??'—'));
         else cell.append(tag);
         if(key==='platforms'&&p.platforms?.length){
           for(const platform of p.platforms){
             const [brand,...parts]=platform.label.split('-');
             if(!platform.url){
               const label=document.createElement('b'),name=document.createElement('span');
               label.textContent=brand;
               name.textContent=parts.join('-');
               cell.append(label,name);
               continue;
             }
             const link=document.createElement('a'),logo=new Image(),caption=document.createElement('span');
             logo.alt=brand;logo.src='art/caveduck.png';
             caption.textContent=parts.join('-');
             link.setAttribute('aria-label',platform.label);
             link.append(logo);cell.append(caption);
             link.href=platform.url;link.target='_blank';link.rel='noopener';cell.append(link);
           }
         }else cell.append(key==='age' && p.age!=null ? p.age+'歲' : (p[key]??'—'));
         data.append(cell);
       }
       face.append(data);turn.append(face);
     }
     const toggle=document.createElement('button');
     toggle.type='button';toggle.className='pass-toggle';
     flip.append(toggle);
     function showSide(back){
       flip.dataset.back=String(back);
       toggle.setAttribute('aria-pressed',String(back));
       toggle.setAttribute('aria-label',title+' '+(p.name||'第'+(i+1)+'張')+(back?'，翻回本人':'，查看精神體'));
       turn.firstElementChild.inert=back;
       turn.lastElementChild.inert=!back;
     }
     showSide(false);
     flip.onclick=e=>{
       if(!e.target.closest('a'))showSide(flip.dataset.back!=='true');
     };
     card.append(flip);
     group.lastChild.append(card);
   });
 }
 const staffReveal=new IntersectionObserver(changes=>{
   for(const {target,isIntersecting} of changes){
     target.classList.toggle('arrived',isIntersecting);
     const unit=target.closest('.unit');
     if(target===unit.querySelector('.badge,.badges.fan')){
       unit.querySelector('h3').classList.toggle('arrived',isIntersecting);
       if(unit===staff.querySelector('.unit'))staff.querySelector('.atlas-heading').classList.toggle('arrived',isIntersecting);
     }
   }
 },{rootMargin:'-4% 0px'});
 staff.querySelector('.unit-N .badges').classList.add('fan');
 for(const el of staff.querySelectorAll('.atlas-heading,h3,.badge,.fan')){
   el.classList.add('split-reveal');
   if(el.matches('.badge,.fan'))staffReveal.observe(el);
 }
 if(location.hash){document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})}
})();
