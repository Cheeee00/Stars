(() => {
  'use strict';
  const root = document.getElementById('seasons');
  if (!root) return;
  const byId = id => root.querySelector('#' + id);
  const slider = byId('season-date');
  const playButton = byId('season-play');
  const seasonButtons = Array.from(root.querySelectorAll('[data-season-day]'));
  const radians = Math.PI / 180;
  let latitude = window.StarSite.current.lat * radians;
  let longitude = window.StarSite.current.lon;
  const hexagon = ['capella','pollux','procyon','sirius','rigel','aldebaran'];
  const triangle = ['vega','deneb','altair'];

  // J2000 right ascension in degrees, declination in degrees, visual magnitude.
  const catalogue = {
    capella: [79.17,46.00,.08], pollux: [116.33,28.03,1.14],
    procyon: [114.83,5.22,.34], sirius: [101.29,-16.72,-1.46],
    rigel: [78.63,-8.20,.13], aldebaran: [68.98,16.51,.87],
    betelgeuse: [88.79,7.41,.5], castor: [113.65,31.89,1.58],
    mintaka: [83,-.30,2.2], alnilam: [84.05,-1.20,1.7],
    alnitak: [85.19,-1.94,1.7], bellatrix: [81.28,6.35,1.64],
    saiph: [86.94,-9.67,2.09], vega: [279.23,38.78,.03],
    deneb: [310.36,45.28,1.25], altair: [297.70,8.87,.76],
    arcturus: [213.92,19.18,-.05], spica: [201.30,-11.16,.98],
    regulus: [152.09,11.97,1.35], antares: [247.35,-26.43,1.06],
    polaris: [37.95,89.26,1.98], fomalhaut: [344.41,-29.62,1.16],
    alpheratz: [2.10,29.09,2.06], scheat: [345.94,28.08,2.42],
    markab: [346.19,15.21,2.49], algenib: [3.31,15.18,2.83],
    dubhe: [165.93,61.75,1.79], merak: [165.46,56.38,2.37],
    phecda: [178.46,53.69,2.44], megrez: [183.86,57.03,3.32],
    alioth: [193.51,55.96,1.77], mizar: [200.98,54.93,2.23],
    alkaid: [206.89,49.31,1.86], mirfak: [51.08,49.86,1.79],
    hamal: [31.79,23.46,2], nunki: [283.82,-26.30,2.05],
    kaus: [276.04,-34.38,1.85], shaula: [263.40,-37.10,1.63]
  };
  function svg(tag, attrs, parent) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    parent.appendChild(element);
    return element;
  }
  function project(ra, dec, sidereal) {
    const ha = (sidereal - ra) * radians;
    const d = dec * radians;
    const east = -Math.cos(d) * Math.sin(ha);
    const north = Math.sin(d)*Math.cos(latitude) - Math.cos(d)*Math.cos(ha)*Math.sin(latitude);
    const up = Math.sin(d)*Math.sin(latitude) + Math.cos(d)*Math.cos(ha)*Math.cos(latitude);
    const zenithAngle = Math.acos(Math.max(-1, Math.min(1, up)));
    const scale = zenithAngle * 115 / (Math.PI / 2) / (Math.hypot(east,north) || 1);
    return { x: 180 - east * scale, y: 148 - north * scale, up };
  }
  // Transpose of the standard ICRS-to-Galactic rotation; source latitude b=0.
  const plane = Array.from({ length: 181 }, (_, i) => {
    const angle = i * 2 * radians;
    const x = Math.cos(angle), y = Math.sin(angle);
    return [
      Math.atan2(-.87343709*x - .44482963*y, -.05487556*x + .49410943*y)/radians,
      Math.asin(-.48383502*x + .74698224*y)/radians
    ];
  });
  const band = byId('season-milkyway');
  const bands = [[16,'#7d99ae',.10],[9,'#acbfd1',.09],[3,'#cedce0',.08]].map(
    ([width, stroke, opacity]) => svg('path', { fill: 'none', stroke, opacity, 'stroke-width': width }, band)
  );
  const core = svg('circle',{ r:22, fill:'url(#season-coreglow)' },band);
  let seed = 6031;
  const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const dust = Array.from({ length: 240 }, () => ({
    ra: random()*360, dec: Math.asin(2*random()-1)/radians,
    point: svg('circle',{ r:.35 + random()*.45, fill:'#cedce6', opacity:.35 + random()*.36 },byId('season-grain'))
  }));
  const starLayer = byId('season-stars');
  const dots = Object.fromEntries(Object.entries(catalogue).map(([key, coords]) => [
    key, svg('circle',{ r:2.5 - coords[2]*.39, fill:['antares','betelgeuse','aldebaran','arcturus'].includes(key) ? '#edb88c' : '#e7f1ff' },starLayer)
  ]));
  const lineLayer = byId('season-sky-lines');
  const groups = [
    [hexagon, true,'#e5bd83'], [triangle,true,'#b1d8eb'],
    [['alpheratz','scheat','markab','algenib'],true,'#6f8ea7'],
    [['dubhe','merak','phecda','megrez','dubhe'],false,'#64788e'],
    [['megrez','alioth','mizar','alkaid'],false,'#64788e'],
    [['mintaka','alnilam','alnitak'],false,'#8699b1']
  ].map(([names, close, stroke]) => ({
    names: close ? [...names,names[0]] : names,
    node: svg('path',{ stroke, 'stroke-opacity':.75, 'stroke-width':1.1 },lineLayer)
  }));
  function path(points, cutoff) {
    let result = '', drawing = false;
    for (const point of points) {
      if (point.up < cutoff) { drawing = false; continue; }
      result += (drawing ? 'L' : 'M') + point.x.toFixed(1) + ' ' + point.y.toFixed(1);
      drawing = true;
    }
    return result;
  }
  function move(point, node) {
    node.setAttribute('cx',point.x.toFixed(1));
    node.setAttribute('cy',point.y.toFixed(1));
  }
  const label = svg('text', { fill:'#eed0a0', 'font-size':12, 'text-anchor':'middle', stroke:'#0b1828', 'stroke-width':3, 'paint-order':'stroke' },starLayer);
  const readings = [
    ['春夜里，狮子座和室女座逐渐成为午夜天空的主角，远离银河平面的天区适合寻找星系。','轩辕十四','regulus'],
    ['夏夜朝向人马座一侧。银心的高度和方位取决于观测位置，请参考星图。','银心',null],
    ['秋夜可以从飞马座四边形认起；银河依然横过天空，明亮的核心区已越来越早落下。','飞马座四边形','scheat'],
    ['冬夜朝向银河系外围。图中金线连接冬季大六边形；沿猎户座腰带向东南，可以找到天狼星。','天狼星','sirius']
  ];
  function paint() {
    const day = Number(slider.value);
    const local = new Date(Date.UTC(2026,0,day));
    const text = (local.getUTCMonth()+1) + ' 月 ' + local.getUTCDate() + ' 日';
    byId('season-date-label').value = text;
    slider.setAttribute('aria-valuetext',text + '，北京时间零时');
    // Summer solstice is on the Galactic-centre side of this qualitative plan view.
    const angle = Math.PI - (day - 172)*Math.PI*2/365;
    byId('season-earth').setAttribute('transform','translate(' + (180+82*Math.cos(angle)) + ' ' + (146+82*Math.sin(angle)) + ') rotate(' + angle/radians + ')');
    const utcMidnight = local.getTime() - 8*3600000;
    const jd = utcMidnight/86400000+2440587.5;
    const sidereal = (280.46061837 + 360.98564736629*(jd-2451545) + longitude)%360;
    const projected = Object.fromEntries(Object.entries(catalogue).map(([name,[ra,dec]]) => [name,project(ra, dec, sidereal)]));
    for (const [name,position] of Object.entries(projected)) move(position,dots[name]);
    for (const {ra,dec,point} of dust) move(project(ra,dec,sidereal),point);
    const curve = path(plane.map(([ra,dec])=>project(ra,dec,sidereal)), -.22);
    for (const line of bands) line.setAttribute('d',curve);
    for (const group of groups) group.node.setAttribute('d',path(group.names.map(key=>projected[key]), -.22));
    const center = project(266.42,-29.01,sidereal);
    move(center, core);
    const seasonIndex = day < 34 || day >= 310 ? 3 : day < 126 ? 0 : day < 219 ? 1 : 2;
    const [description, name, target] = readings[seasonIndex];
    const anchor = target ? projected[target] : center;
    label.textContent = anchor.up > .06 ? name : '';
    label.setAttribute('x', Math.max(103, Math.min(257, anchor.x)));
    label.setAttribute('y', Math.max(57, Math.min(245, anchor.y - 7)));
    const localSeason=(latitude<0?['秋','冬','春','夏']:['春','夏','秋','冬'])[seasonIndex];
    byId('season-explanation').textContent = '当地为'+localSeason+'季。以下星群是北半球中纬度的季节性参考，实际可见性以星图为准。'+description;
    for (const btn of seasonButtons) {const d=+btn.dataset.seasonDay;btn.textContent=(latitude<0?{79:'秋分',172:'冬至',266:'春分',356:'夏至'}:{79:'春分',172:'夏至',266:'秋分',356:'冬至'})[d];btn.setAttribute('aria-pressed',String(d === day));}
  }
  let timer;
  function stop() {
    clearInterval(timer);
    timer = undefined;
    playButton.setAttribute('aria-pressed','false');
    playButton.textContent = '播放全年';
  }
  slider.addEventListener('input', () => { stop(); paint(); });
  for (const btn of seasonButtons) btn.addEventListener('click', () => {
    stop(); slider.value = btn.dataset.seasonDay; paint();
  });
  playButton.addEventListener('click', () => {
    if (timer !== undefined) { stop(); return; }
    playButton.setAttribute('aria-pressed','true');
    playButton.textContent = '暂停播放';
    timer = setInterval(() => { slider.value = Number(slider.value)%365 + 1; paint(); },75);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { if (!entries[0].isIntersecting) stop(); }).observe(root);
  }
  window.StarSite.subscribe(site=>{latitude=site.lat*radians;longitude=site.lon;paint();});
})();
