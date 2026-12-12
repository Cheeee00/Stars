(() => {
  const chapter = document.getElementById('photo');
  if (!chapter) return;
  const get = name => chapter.querySelector('#ph-' + name);
  const value = name => Number(get(name).value);
  const write = (name, content) => { get(name).textContent = content; };
  const svgNS = 'http://www.w3.org/2000/svg';

  function shape(parent, tag, attributes) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, val] of Object.entries(attributes)) node.setAttribute(key, val);
    parent.append(node);
    return node;
  }
  function caption(parent, x, y, content, anchor = 'middle') {
    const text = shape(parent, 'text', {x, y, fill:'#b4c5d4', 'text-anchor':anchor, 'font-size':11});
    text.textContent = content;
  }
  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function duration(seconds) {
    const rounded = Math.round(seconds * 1000) / 1000;
    const h = Math.floor(rounded / 3600);
    const m = Math.floor(rounded / 60) % 60;
    const s = Number((rounded % 60).toFixed(3));
    return [h && h + ' 小时', m && m + ' 分', (s || !rounded) && s + ' 秒'].filter(Boolean).join(' ');
  }

  // Manual playback and scrubbing use the same range input and rendering function.
  function playback(buttonName, sliderName, simulatedPerSecond, render, owner) {
    const button = get(buttonName), slider = get(sliderName);
    const original = button.textContent;
    let request = 0;
    function stop() {
      cancelAnimationFrame(request);
      request = 0;
      button.textContent = original;
      button.setAttribute('aria-pressed', 'false');
    }
    slider.addEventListener('input', () => { stop(); render(); });
    button.addEventListener('click', () => {
      if (request) { stop(); return; }
      if (+slider.value >= +slider.max) slider.value = slider.min;
      const initial = Number(slider.value);
      const started = performance.now();
      const interval = matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 40;
      let lastRender = -Infinity;
      button.textContent = '暂停';
      button.setAttribute('aria-pressed','true');
      function step(now) {
        const position = Math.min(+slider.max, initial + (now - started) * simulatedPerSecond / 1000);
        if (now - lastRender >= interval || position >= +slider.max) {
          slider.value = position;
          render();
          lastRender = now;
        }
        if (position < +slider.max) request = requestAnimationFrame(step);
        else stop();
      }
      request = requestAnimationFrame(step);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting && request) stop();
      });
      observer.observe(owner);
    }
    return stop;
  }

  function makeTrack(svg, exposure, gap, maxTime, width, color) {
    svg.replaceChildren();
    const inset = 8, span = width - inset*2;
    const x = t => inset + span * t / maxTime;
    const blocks = shape(svg,'g',{fill:color,opacity:.8});
    const cycle = exposure + gap;
    // At this scale adjacent or sub-pixel cycles merge into one temporal coverage band.
    if (gap === 0 || span * cycle / maxTime < 1) {
      shape(blocks,'rect',{x:inset,y:7,width:span,height:12,rx:2});
    } else {
      for (let start=0; start<maxTime; start+=cycle) {
        const end = Math.min(maxTime,start+exposure);
        shape(blocks,'rect',{x:x(start),y:7,width:Math.min(x(maxTime)-x(start),Math.max(1.5,x(end)-x(start))),height:12,rx:1});
      }
    }
    for (let tick=0; tick<=4; tick++) {
      const time = maxTime*tick/4;
      caption(svg,x(time),38,time+' s',tick===0?'start':tick===4?'end':'middle');
    }
    return x;
  }

  const clockMax=7200, zoomLength=60, omega=2*Math.PI/86164;
  const cameraStars = get('camera-stars'), cameraRandom = random(73);
  const pole={x:160,y:36};
  const field=Array.from({length:150},()=> {
    const x=cameraRandom()*500-50,y=cameraRandom()*220-45;
    return {rho:Math.max(.1,Math.hypot(x-pole.x,y-pole.y)),angle:Math.atan2(y-pole.y,x-pole.x),r:.35+cameraRandom(),opacity:.48+cameraRandom()*.5};
  });
  const pos=(star,t)=>[pole.x+star.rho*Math.cos(star.angle-t*omega),pole.y+star.rho*Math.sin(star.angle-t*omega)];
  for(const star of field){
    const [cx,cy]=pos(star,0);
    shape(cameraStars,'circle',{cx,cy,r:star.r,fill:'#f5e6d2',opacity:star.opacity});
  }
  const clouds=get('cloud-layer'), originalCloud=clouds.firstElementChild;
  // Tile cloud patterns so new clouds enter naturally as old clouds leave the view.
  for(const dx of [-420,420]){
    const copy=originalCloud.cloneNode(true);copy.setAttribute('transform','translate('+dx+' 0)');clouds.append(copy);
  }
  const stackSvg=get('clock-stack');
  shape(stackSvg,'rect',{width:400,height:130,fill:'url(#ph-night)'});
  const stackGroup=shape(stackSvg,'g',{'stroke-linecap':'butt',fill:'none'});
  const stackPaths=field.map(star=>shape(stackGroup,'path',{stroke:'#f5e6d2','stroke-width':star.r*1.5,opacity:star.opacity}));
  shape(stackSvg,'path',{d:'M0 90l53-23 47 19 64-37 47 31 39-16 51 25 54-38 45 24v55H0',fill:'#263650'});
  shape(stackSvg,'path',{d:'M0 110l62-25 63 24 48-12 52 10 75-19 55 12 45-17v47H0',fill:'#142335'});
  const tracks={};
  const completed=(time,exp,gap)=>Math.max(0,Math.floor((time+gap+1e-8)/(exp+gap)));
  function overview(svg,exposure,gap,color){
    svg.replaceChildren();
    const x=t=>8+384*t/clockMax,cycle=exposure+gap,periods=Math.ceil(clockMax/cycle);
    const g=shape(svg,'g',{fill:color,opacity:.8});
    if(periods>450||384*cycle/clockMax<1.5){
      // Dense overview is intentionally an aggregate, not a fake continuous exposure.
      shape(g,'rect',{x:8,y:7,width:384,height:12,rx:2,opacity:Math.max(.16,exposure/cycle)});
      for(let t=0;t<clockMax;t+=300)shape(g,'path',{d:'M'+x(t)+' 7v12',stroke:'#101d2b','stroke-width':.65,opacity:.55});
    }else for(let k=0;k<periods;k++){
      const st=k*cycle,en=Math.min(clockMax,st+exposure);
      shape(g,'rect',{x:x(st),y:7,width:Math.max(.4,x(en)-x(st)),height:12,stroke:'#101d2b','stroke-width':.35});
    }
    for(let t=0;t<=clockMax;t+=1800)caption(svg,x(t),38,t===0?'0':t/3600+' h',t===0?'start':t===clockMax?'end':'middle');
    return x;
  }
  function zoomTrack(svg,time,exp,gap,color){
    svg.replaceChildren();
    const start=Math.min(clockMax-zoomLength,Math.max(0,Math.floor(time/zoomLength)*zoomLength)),end=start+zoomLength;
    const x=t=>8+384*(t-start)/zoomLength,cycle=exp+gap;
    const first=Math.max(0,Math.floor(start/cycle)),last=Math.ceil(end/cycle);
    shape(svg,'rect',{x:8,y:7,width:384,height:20,rx:2,fill:'#07121e'});
    if(last-first>240){
      shape(svg,'rect',{x:8,y:7,width:384,height:20,fill:color,opacity:Math.max(.15,exp/cycle)});
      caption(svg,200,40,'曝光过密，局部图以占空比显示');
    }else for(let k=first;k<last;k++){
      const st=k*cycle,en=st+exp,lo=Math.max(start,st),hi=Math.min(end,en);
      if(hi<=lo)continue;
      const w=x(hi)-x(lo);
      shape(svg,'rect',{x:x(lo),y:7,width:Math.min(x(end)-x(lo),Math.max(1.2,w)),height:20,fill:color,opacity:k%2?.72:1});
      // Frame boundary remains visible even with zero real gap; do not subtract from exposure time.
      if(st>=start&&st<end)shape(svg,'path',{d:'M'+x(st)+' 7v20',stroke:'#07121e','stroke-width':.85});
      if(w>24)caption(svg,x(lo)+w/2,20,'#'+(k+1));
    }
    for(let t=0;t<=60;t+=15)caption(svg,x(start+t),52,t+' s',t===0?'start':t===60?'end':'middle');
    const at=x(Math.max(start,Math.min(end,time)));
    shape(svg,'path',{d:'M'+at+' 2v30',stroke:'#fff6dd','stroke-width':1.7});
    return duration(start)+' – '+duration(end);
  }
  function drawClockStack(n,exp,gap){
    const elapsed=n>0?(n-1)*(exp+gap)+exp:0;
    for(const [i,star] of field.entries()){
      const path=stackPaths[i];
      if(n===0){path.setAttribute('d','');continue;}
      const a=pos(star,0),b=pos(star,elapsed);
      path.setAttribute('d','M'+a.join(' ')+' A'+star.rho+' '+star.rho+' 0 0 0 '+b.join(' '));
      if(gap>0)path.setAttribute('stroke-dasharray',(star.rho*omega*exp)+' '+(star.rho*omega*gap));
      else path.removeAttribute('stroke-dasharray');
    }
    write('clock-stack-state',n+' 张 · '+(elapsed*omega*180/Math.PI).toFixed(2)+'°');
    write('clock-stack-exposure','累计曝光 '+duration(n*exp));
  }
  function updateClock() {
    const time=value('clock');
    write('clock-label',duration(time));
    clouds.setAttribute('transform','translate('+((time*.15)%420)+' 0)');
    cameraStars.setAttribute('transform','rotate('+(-time*omega*180/Math.PI)+' '+pole.x+' '+pole.y+')');
    for(const [name,track] of Object.entries(tracks)){
      const cycle=track.exposure+track.gap,n=completed(time,track.exposure,track.gap);
      const active=time%cycle<track.exposure;
      track.cursor.setAttribute('d','M'+track.x(time)+' 2v20');
      write(name+'-state',time>=clockMax?'结束':active?'曝光中':'等待中');
      write(name+'-frames','已拍 '+n.toLocaleString('zh-CN')+' 张');
      write(name+'-accum','累计曝光 '+duration(n*track.exposure));
      write(name+'-window',zoomTrack(get(name+'-zoom'),time,track.exposure,track.gap,track.color));
      if(name==='night')drawClockStack(n,track.exposure,track.gap);
    }
  }

  function calculate() {
    const seconds=value('sec'), count=seconds*value('fps');
    write('sec-out',seconds+' 秒');
    write('count','两台相机各拍 '+count.toLocaleString('zh-CN')+' 张，分别得到 '+seconds+' 秒视频。上方快门图已同步到这些设置。');
    const totals=[];
    for(const [name,color] of [['day','#e8be82'],['night','#9cc3e8']]) {
      const exposure=value(name+'-exp'), gap=value(name+'-gap');
      const total=count*exposure+(count-1)*gap;
      totals.push(total);
      write(name+'-gap-out',gap+' 秒');
      if(name==='night') write('night-exp-out',exposure+' 秒');
      write(name+'-recipe','曝光 '+exposure+' 秒 · 间隙 '+gap+' 秒');
      write(name+'-total',duration(total));
      write(name+'-details','累计曝光 '+duration(count*exposure)+' · 理想占空比 '+Number((100*exposure/(exposure+gap)).toFixed(2))+'% · 时间压缩 '+Number((total/seconds).toFixed(2))+'×');
      const svg=get(name+'-track');
      const x=overview(svg,exposure,gap,color);
      const cursor=shape(svg,'path',{stroke:'#fff6dd','stroke-width':2});
      tracks[name]={exposure,gap,x,cursor,color};
    }
    const maximum=Math.max(...totals);
    for (const [i,name] of ['day','night'].entries()) get(name+'-bar').style.width=totals[i]/maximum*100+'%';
    updateClock();
  }
  const parameters=['sec','fps','day-exp','day-gap','night-exp','night-gap'];
  for (const id of parameters) get(id).addEventListener('input',calculate);
  get('reset').addEventListener('click', () => {
    parameters.forEach((id,i) => { get(id).value=[10,30,'.01',5,20,1][i]; });
    calculate();
  });
  calculate();
  const stopClock=playback('clock-play','clock',480,updateClock,get('clock').closest('article'));
  chapter.querySelectorAll('[data-ph-clock]').forEach(b=>b.addEventListener('click',()=>{stopClock();get('clock').value=b.dataset.phClock;updateClock();}));

  const fieldRandom = random(49);
  const stars = Array.from({length:125}, () => {
    const x = fieldRandom()*490-45, y = fieldRandom()*232-31;
    return {rho:Math.hypot(x-175,y-48), angle:Math.atan2(y-48,x-175), size:.5+fieldRandom()*1.2,
      color:fieldRandom()<.2?'#e6c99f':'#c1dbf3'};
  });

  function stackView(svg) {
    shape(svg,'rect',{width:400,height:170,fill:'url(#ph-night)'});
    const group=shape(svg,'g',{'stroke-linecap':'round',fill:'none'});
    const paths=stars.map(s=>shape(group,'path',{stroke:s.color,'stroke-width':s.size}));
    shape(svg,'path',{d:'M0 140l34-14 31 9 42-22 26 10 45-13 33 16 40-8 45 15 54-30 50 19v48H0Z',fill:'#1b2b40'});
    shape(svg,'path',{d:'M0 155l75-18 43 13 40-8 58 15 47-14 44 5 55-15 38 11v26H0Z',fill:'#101d29'});
    return paths;
  }
  const currentPaths=stackView(get('current')), stackedPaths=stackView(get('stacked'));
  function renderFrames() {
    const n=value('stack');
    const anglePerFrame=-2*Math.PI*20/86164;
    function point(star,frame) {
      const phase=star.angle+frame*anglePerFrame;
      return (175+star.rho*Math.cos(phase)).toFixed(2)+' '+(48+star.rho*Math.sin(phase)).toFixed(2);
    }
    stars.forEach((star,i)=>{
      const arc=' A '+star.rho.toFixed(3)+' '+star.rho.toFixed(3)+' 0 0 0 '+point(star,n);
      currentPaths[i].setAttribute('d','M '+point(star,n-1)+arc);
      stackedPaths[i].setAttribute('d','M '+point(star,0)+arc);
    });
    write('stack-label','第 '+n+' / 150 张 · '+duration(20*n));
  }
  const stopStack=playback('stack-play','stack',16,renderFrames,get('stack').closest('article'));
  for (const [id,n] of [['stack-full',150],['stack-reset',1]]) {
    get(id).addEventListener('click',()=>{ stopStack(); get('stack').value=n; renderFrames(); });
  }
  renderFrames();

  let catchSeed=197;
  function renderCatch() {
    const exp=value('catch-exp'), gap=value('catch-gap');
    write('catch-exp-out',exp+' 秒');
    write('catch-gap-out',gap+' 秒');
    const rng=random(catchSeed);
    // One event per ten-second bin keeps overlapping symbols uncommon.
    const events=Array.from({length:12},(_,i)=>i*10+1+rng()*8);
    for (const [track,status,delay] of [['catch-a','hit-top',gap],['catch-b','hit-bottom',0]]) {
      const svg=get(track);
      const x=makeTrack(svg,exp,delay,120,560,'#587a94');
      let hits=0;
      for (const t of events) {
        const at=x(t);
        if (t%(exp+delay)<exp) {
          hits++;
          shape(svg,'circle',{cx:at,cy:13,r:3.8,fill:'#f4d29f',stroke:'#102236'});
        } else {
          shape(svg,'path',{d:'M'+(at-3)+' 10l6 6m0-6l-6 6',fill:'none',stroke:'#ffa39a','stroke-width':2});
        }
      }
      write(status,hits+' / 12 颗 · 占空比 '+Math.round(100*exp/(exp+delay))+'%');
    }
  }
  for (const id of ['catch-exp','catch-gap']) get(id).addEventListener('input',renderCatch);
  get('catch-new').addEventListener('click',()=>{ catchSeed++; renderCatch(); });
  get('catch-zero').addEventListener('click',()=>{ get('catch-gap').value=0; renderCatch(); });
  renderCatch();
})();
