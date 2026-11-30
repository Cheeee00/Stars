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

  const cameraStars = get('camera-stars'), cameraRandom = random(73);
  for(let i=0;i<100;i++) {
    shape(cameraStars,'circle',{cx:cameraRandom()*420-10,cy:cameraRandom()*100,r:.35+cameraRandom(),fill:'#f5e6d2',opacity:.48+cameraRandom()*.5});
  }

  const tracks = {};
  function updateClock() {
    const time = value('clock');
    write('clock-label', Number(time.toFixed(1))+' 秒');
    get('cloud-layer').setAttribute('transform','translate('+time*1.45+' 0)');
    cameraStars.setAttribute('transform','rotate('+(-time/240)+' 160 36)');
    for (const [name, track] of Object.entries(tracks)) {
      const cycle = track.exposure + track.gap;
      const complete = Math.max(0, Math.floor((time + track.gap + 1e-8)/cycle));
      const currentPeriod = Math.floor((time + 1e-8)/cycle);
      const active = time-currentPeriod*cycle < track.exposure;
      const x = track.x(time);
      track.cursor.setAttribute('d','M'+x+' 2v20');
      write(name+'-state',active?'曝光中':'等待中');
      write(name+'-frames','已拍 '+complete+' 张');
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
      const x=makeTrack(svg,exposure,gap,60,400,color);
      const cursor=shape(svg,'path',{stroke:'#fff6dd','stroke-width':2});
      tracks[name]={exposure,gap,x,cursor};
    }
    const maximum=Math.max(...totals);
    for (const [i,name] of ['day','night'].entries()) get(name+'-bar').style.width=totals[i]/maximum*100+'%';
    updateClock();
  }
  const parameters=['sec','fps','day-exp','day-gap','night-exp','night-gap'];
  for (const id of parameters) get(id).addEventListener('input',calculate);
  get('reset').addEventListener('click', () => {
    parameters.forEach((id,i) => { get(id).value=[10,30,'.01',5,20,0][i]; });
    calculate();
  });
  calculate();
  playback('clock-play','clock',4,updateClock,get('clock').closest('article'));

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
