// Interactive figures for the two views of a shower. No animation runs on page load.
(() => {
  const get = id => document.getElementById(id);
  if (!get('mt-phase')) return;
  const namespace = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

  function node(parent, tag, attributes) {
    const child = document.createElementNS(namespace, tag);
    for (const [key, value] of Object.entries(attributes)) child.setAttribute(key, value);
    parent.append(child);
    return child;
  }
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function stars(id, seed, height, count) {
    const next = random(seed);
    for (let i = 0; i < count; i++) {
      node(get(id), 'circle', {cx:next()*400, cy:next()*height, r:.35+next()*.9,
        fill:'#deedf5', opacity:.17+next()*.62});
    }
  }
  stars('mt-orbit-stars', 143, 252, 104);
  stars('mt-atmo-stars', 1042, 136, 79);
  stars('mt-side-stars', 91, 170, 61);
  stars('mt-gem-stars', 19, 252, 127);

  // A user can stop either animation; a tab switch or scroll away also suspends it.
  function player(section, button, restingLabel, duration, render) {
    let progress = 0;
    let start = 0;
    let frame = 0;
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      button.setAttribute('aria-pressed', 'false');
      button.textContent = restingLabel;
    }
    function tick(now) {
      progress = clamp((now-start)/duration);
      render(reduced.matches ? Math.floor(progress*12)/12 : progress);
      if (progress >= 1) stop();
      else frame = requestAnimationFrame(tick);
    }
    button.addEventListener('click', () => {
      if (frame) { stop(); return; }
      if (progress >= 1) progress = 0;
      start = performance.now() - duration*progress;
      button.setAttribute('aria-pressed', 'true');
      button.textContent = '暂停';
      frame = requestAnimationFrame(tick);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) stop();
      }).observe(section);
    }
    return value => { stop(); progress = value; render(value); };
  }

  const path = get('mt-stream-path');
  const length = path.getTotalLength();
  const dust = [];
  const next = random(42);
  for (let i=0; i<170; i++) {
    const along = next();
    const center = path.getPointAtLength(length*along);
    const spread = (next()+next()-1)*14;
    const dot = node(get('mt-debris'), 'circle', {
      cx:center.x+spread, cy:center.y+(next()-.5)*8, r:.45+next()*.85, fill:'#ebc38e'
    });
    dust.push({dot, along, opacity:.25+next()*.64});
  }
  const phaseButtons = [...document.querySelectorAll('[data-mt-stage]')];
  const stops = [.06,.40,.68,.92];
  const phaseText = [
    '彗星接近太阳时，升华的气体可以带出尘埃，留下沿相近轨道运行的微小颗粒。',
    '不同颗粒的速度略有差异；经过许多次公转，颗粒逐渐分散在母体轨道附近。',
    '地球经过轨道交会处，许多颗粒陆续进入大气。地球每年回到这一带，流星雨也在相近日期出现。',
    '放大其中一颗：流星体高速进入高层大气，出现短暂光迹；多数细小颗粒在到达地面前便已耗尽。'
  ];
  let lastStage = -1;
  let lastDust = -1;
  function drawFormation(t) {
    get('mt-phase').value = (100*t).toFixed(1);
    const stage = t < .25 ? 0 : t < .58 ? 1 : t < .77 ? 2 : 3;
    if (stage !== lastStage) {
      phaseButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === stage)));
      get('mt-phase-note').textContent = phaseText[stage];
      lastStage = stage;
    }
    const quantized = Math.round(clamp(t/.56)*80)/80;
    if (quantized !== lastDust) {
      // The stream expands along its orbit. Timescales are intentionally compressed.
      const halfWidth = .038 + quantized*.95;
      for (const grain of dust) {
        grain.dot.setAttribute('opacity', grain.opacity*clamp((halfWidth-Math.abs(grain.along-.22))*18));
      }
      lastDust = quantized;
    }
    const parent = path.getPointAtLength(length*(.22+.74*clamp(t/.75)));
    get('mt-parent').setAttribute('transform', 'translate('+parent.x+' '+parent.y+')');
    const angle = (-3.45+3.45*clamp(t/.68));
    get('mt-earth').setAttribute('transform',
      'translate('+(166+102*Math.cos(angle))+' '+(126+63*Math.sin(angle))+')');
    get('mt-meeting').setAttribute('opacity', stage>=2 ? .95 : .32);
    const entry = clamp((t-.70)/.30);
    const pos = 'translate('+(67+169*entry)+' '+(33+123*entry)+')';
    get('mt-grain').setAttribute('transform', pos);
    get('mt-grain').setAttribute('opacity', 1-clamp((entry-.23)*5));
    get('mt-flash').setAttribute('transform', pos+' rotate(36)');
    get('mt-flash').setAttribute('opacity', clamp((entry-.24)*4)*clamp((1-entry)*8));
  }
  const selectPhase = player(get('meteors'), get('mt-play'), '播放过程', 10000, drawFormation);
  phaseButtons.forEach((button, index) => button.addEventListener('click', () => selectPhase(stops[index])));
  get('mt-phase').addEventListener('input', event => selectPhase(event.target.value/100));
  selectPhase(0);

  const origin = {x:159, y:76};
  const tracks = [];
  let batch = 0;
  let showGuides = false;
  const starts = [[36,42],[105,15],[158,36],[221,8],[262,47],[325,20]];
  const angles = [2.36,1.77,.93,.52,.18,-.29];
  function setBatch() {
    get('mt-parallels').replaceChildren();
    get('mt-observed').replaceChildren();
    get('mt-projections').replaceChildren();
    tracks.length = 0;
    const variation = random(8052+batch*97);
    starts.forEach(([x,y], i) => {
      const parallelGroup = get('mt-parallels');
      const dx = 60, dy = 110;
      node(parallelGroup, 'path', {d:'M'+x+' '+y+' l'+dx+' '+dy,
        stroke:'#9bb7c0', opacity:.48, 'stroke-dasharray':'2 4', fill:'none'});
      node(parallelGroup, 'path', {d:'M'+(x+dx-5)+' '+(y+dy-3)+' l5 3 0 -6',
        stroke:'#b6cdd0', fill:'none'});
      const sideStreak = node(parallelGroup,'line', {stroke:'#f2d9ae','stroke-width':2.3,'stroke-linecap':'round'});
      const dot = node(parallelGroup,'circle',{r:2.2,fill:'#ffe4ae'});
      // A path parallel to the viewing axis projects along a ray from the vanishing point.
      // For equal approach distances the image segment scales with its radial offset.
      const a = angles[i]+(variation()-.5)*.16;
      const nearOffset = (i>=4 ? 90 : 47) + variation()*29;
      const vx = Math.cos(a)*nearOffset, vy = Math.sin(a)*nearOffset;
      node(get('mt-projections'),'line',{x1:origin.x,y1:origin.y,
        x2:origin.x+vx,y2:origin.y+vy, stroke:'#b2c8d5','stroke-width':1,'stroke-dasharray':'3 4','opacity':.78});
      const trail = node(get('mt-observed'),'line',{stroke:'#f3d59f','stroke-width':1.9,'stroke-linecap':'round'});
      const head = node(get('mt-observed'),'circle',{r:1.8,fill:'#fff6d2'});
      tracks.push({x,y,dx,dy,vx,vy,sideStreak,dot,trail,head});
    });
  }
  function drawRadiant(t) {
    tracks.forEach((track,i) => {
      const {x,y,dx,dy,vx,vy,sideStreak,dot,trail,head} = track;
      const p = clamp((t-i*.125)/.36);
      const side = .25+p*.73;
      const tail = Math.max(.25,side-.20);
      sideStreak.setAttribute('x1', x+dx*tail);
      sideStreak.setAttribute('y1', y+dy*tail);
      sideStreak.setAttribute('x2', x+dx*side);
      sideStreak.setAttribute('y2', y+dy*side);
      dot.setAttribute('cx', x+dx*side);
      dot.setAttribute('cy', y+dy*side);
      const scale = 1/(1-.35*p);
      trail.setAttribute('x1', origin.x+vx); trail.setAttribute('y1', origin.y+vy);
      trail.setAttribute('x2', origin.x+vx*scale); trail.setAttribute('y2', origin.y+vy*scale);
      head.setAttribute('cx', origin.x+vx*scale); head.setAttribute('cy', origin.y+vy*scale);
      head.setAttribute('opacity', p>0 ? 1 : 0);
    });
  }
  const seekRadiant = player(get('radiant'), get('mt-rad-play'), '播放掠过过程', 4200, drawRadiant);
  function toggleGuide(value) {
    showGuides = value;
    get('mt-lines').setAttribute('aria-pressed',String(value));
    get('mt-lines').textContent = value ? '隐藏反向延长线' : '显示反向延长线';
    get('mt-rad-label').setAttribute('visibility',value?'visible':'hidden');
    get('mt-projections').setAttribute('visibility',value?'visible':'hidden');
  }
  get('mt-lines').addEventListener('click', () => toggleGuide(!showGuides));
  get('mt-new').addEventListener('click', () => { batch++; setBatch(); seekRadiant(1); });
  setBatch(); toggleGuide(false); seekRadiant(1);
})();
