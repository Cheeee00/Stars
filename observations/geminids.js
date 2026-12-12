// Beijing time 2026-12-12 20:00. Longitude east and azimuth clockwise from true north.
(() => {
  const oldSections = new Set(['#seasons', '#meteors', '#photo']);
  if (oldSections.has(location.hash)) {
    location.replace('../index.html' + location.hash);
    return;
  }

  const get = (id) => document.getElementById(id);
  const svgNS = 'http://www.w3.org/2000/svg';
  const rad = Math.PI / 180;
  let latitude = window.StarSite.current.lat * rad;
  let longitude = window.StarSite.current.lon;
  const firstJD = Date.UTC(2026, 11, 12, 12) / 86400000 + 2440587.5;
  const center = 190;
  const radius = 145;
  const slider = get('sky-time');
  const play = get('sky-play');

  function ground(positionRA, positionDec, julianDay) {
    const stellarTime = 280.46061837 + 360.98564736629 * (julianDay - 2451545) + longitude;
    const hourAngle = ((stellarTime - positionRA) % 360) * rad;
    const dec = positionDec * rad;
    const altitude = Math.asin(Math.sin(latitude) * Math.sin(dec)
      + Math.cos(latitude) * Math.cos(dec) * Math.cos(hourAngle)) / rad;
    const azimuth = Math.atan2(-Math.sin(hourAngle),
      Math.tan(dec) * Math.cos(latitude) - Math.sin(latitude) * Math.cos(hourAngle)) / rad;
    return { az: (azimuth + 360) % 360, alt: altitude };
  }

  function radiantAt(minutes) {
    const julianDay = firstJD + minutes / 1440;
    // Table 6 gives 108° on Dec 10 and 113° on Dec 15, evaluated at 00:00 UTC.
    const ra = 108 + julianDay - (Date.UTC(2026, 11, 10) / 86400000 + 2440587.5);
    return ground(ra, 33, julianDay);
  }

  function plot({ az, alt }) {
    const distance = (90 - alt) / 90 * radius;
    return [center + distance * Math.sin(az * rad), center - distance * Math.cos(az * rad)];
  }

  function path(points) {
    return points.map((p, index) => (index ? 'L' : 'M') + p.map(n => n.toFixed(2)).join(' ')).join(' ');
  }

  function altitudePoint(minutes, altitude) {
    return [46 + minutes / 480 * 280, 118 - altitude / 90 * 102];
  }

  function node(name, attributes, parent) {
    const element = document.createElementNS(svgNS, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    parent.append(element);
    return element;
  }

  const dialTicks = get('sky-dial-ticks');
  for (let az = 0; az < 360; az += 5) {
    const coords = [plot({ az, alt: -1 }), plot({ az, alt: az % 30 ? -2.5 : -4 })];
    node('path', { d: path(coords), stroke: az % 30 ? '#47616b' : '#94b0ba' }, dialTicks);
  }
  function updateTracks(){
    const track=[],altitudeTrack=[];
    for(let t=0;t<=480;t+=5){const p=radiantAt(t);track.push(plot(p));altitudeTrack.push(altitudePoint(t,p.alt));}
    get('radiant-track').setAttribute('d',path(track));
    get('altitude-curve').setAttribute('d',path(altitudeTrack));
  }
  function updateNight(){
    const eps=23.44*rad,newMoon=Date.UTC(2026,11,9,0,51),start=Date.UTC(2026,11,12,9);
    const eq=L=>[Math.atan2(Math.cos(eps)*Math.sin(L*rad),Math.cos(L*rad))/rad,Math.asin(Math.sin(eps)*Math.sin(L*rad))/rad];
    function sample(t){
      const ms=start+t*60000,d=(ms-Date.UTC(2000,0,1,12))/86400000,jd=ms/86400000+2440587.5;
      const L=280.46+.9856474*d+1.915*Math.sin((357.528+.9856003*d)*rad)+.020*Math.sin(2*(357.528+.9856003*d)*rad);
      const sun=ground(...eq(L),jd).alt,moon=ground(...eq(L+360*(ms-newMoon)/86400000/29.53059),jd).alt;
      return {sun,moon};
    }
    const x=t=>45+t/660*282;
    const track=(key,y,test)=>{let d='',open=false;for(let t=0;t<=660;t+=1){const yes=test(sample(t)[key]);if(yes&&!open){d+='M'+x(t).toFixed(2)+' '+y;open=true;}if(open&&(!yes||t===660)){d+='H'+x(t).toFixed(2);open=false;}}return d;};
    get('site-moon-track').setAttribute('d',track('moon',19,h=>h>0));get('site-dark-track').setAttribute('d',track('sun',50,h=>h<-18));
    let minutes=0;for(let t=0;t<660;t++){const p=sample(t+.5);if(p.sun<-18&&p.moon<=0)minutes++;}
    get('site-night-summary').textContent='图示11小时窗口内，无月天文黑夜约 '+Math.floor(minutes/60)+' 小时 '+minutes%60+' 分钟。';
  }
  function updateTable(){
    const rows=document.querySelectorAll('.gem-details tbody tr');
    [0,120,240,360,480].forEach((t,i)=>{const p=radiantAt(t);if(!rows[i])return;rows[i].cells[1].textContent=directionName(p.az)+' '+Math.round(p.az)+'°';rows[i].cells[2].textContent=Math.round(p.alt)+'°';});
  }

  // Bright reference stars, approximate equatorial coordinates (degrees).
  // Farther from the horizon than the rounding precision required for finding Gemini.
  const referenceStars = [
    [113.65, 31.89, 1.6], [116.33, 28.03, 1.9], [99.43, 16.40, 1.2], [100.98, 25.13, 1.3],
    [84.05, -1.20, 1.4], [85.19, -1.94, 1.5], [83.00, -0.30, 1.4], [78.63, -8.20, 2],
    [88.79, 7.41, 2], [81.28, 6.35, 1.4], [86.94, -9.67, 1.3], [101.29, -16.72, 2.5],
    [114.83, 5.23, 2], [79.17, 46.00, 2], [68.98, 16.51, 2], [81.57, 28.61, 1.6],
    [37.95, 89.26, 1.4], [51.08, 49.86, 1.6], [47.04, 40.96, 1.3],
    [10.13, 56.54, 1.5], [14.18, 60.72, 1.3], [21.45, 60.24, 1.2]
  ];
  const stars = referenceStars.map(([ra, dec, size]) => ({
    ra, dec, element: node('circle', { r: size, opacity: .82 }, get('reference-stars'))
  }));

  // At elevation 40°, the spherical cosine rule gives two azimuths at
  // a separation of 50°. Since sin(40°) = cos(50°), this form is stable at the zenith.
  function gazeBearings({ az, alt }) {
    if (alt <= 0) return [];
    const height = alt * rad;
    const cosOffset = Math.tan(40 * rad) * Math.cos(height) / (1 + Math.sin(height));
    const offset = Math.acos(cosOffset) / rad;
    return [(az + offset) % 360, (az - offset + 360) % 360];
  }

  function gazeOutline(bearing) {
    const altitude = 40 * rad;
    const angle = 10 * rad;
    const points = [];
    for (let direction = 0; direction <= 360; direction += 10) {
      const theta = direction * rad;
      const h = Math.asin(Math.sin(altitude) * Math.cos(angle)
        + Math.cos(altitude) * Math.sin(angle) * Math.cos(theta));
      const a = bearing + Math.atan2(Math.sin(theta) * Math.sin(angle) * Math.cos(altitude),
        Math.cos(angle) - Math.sin(altitude) * Math.sin(h)) / rad;
      points.push(plot({ az: a, alt: h / rad }));
    }
    return path(points) + ' Z';
  }

  function directionName(angle) {
    const names = ['正北', '北偏东', '东北偏北', '东北', '东北偏东', '东偏北',
      '正东', '东偏南', '东南偏东', '东南', '东南偏南', '南偏东',
      '正南', '南偏西', '西南偏南', '西南', '西南偏西', '西偏南',
      '正西', '西偏北', '西北偏西', '西北', '西北偏北', '北偏西'];
    // Reserve cardinal names for values within 3°, then describe their nearest side.
    const nearestCardinal = Math.round(angle / 90);
    const delta = angle - nearestCardinal * 90;
    const cardinalIndex = (nearestCardinal * 6) % 24;
    if (Math.abs(delta) <= 3) return names[cardinalIndex];
    if (Math.abs(delta) < 22.5) return names[(cardinalIndex + Math.sign(delta) + 24) % 24];
    return names[Math.round(angle / 15) % 24];
  }

  function render() {
    const minutes = Number(slider.value);
    const radiant = radiantAt(minutes);
    const [x, y] = plot(radiant);
    get('radiant-marker').setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    const bearings = gazeBearings(radiant);
    get('gaze-area').setAttribute('d', bearings.map(gazeOutline).join(' '));
    for (const star of stars) {
      const position = ground(star.ra, star.dec, firstJD + minutes / 1440);
      const [sx, sy] = plot(position);
      star.element.setAttribute('cx', sx);
      star.element.setAttribute('cy', sy);
    }
    const totalMinutes = 20 * 60 + minutes;
    const day = totalMinutes < 1440 ? '12' : '13';
    const hour = Math.floor(totalMinutes / 60) % 24;
    const clock = String(hour).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
    const dayName = '12 月 ' + day + ' 日';
    get('sky-clock').value = clock;
    get('dial-date').textContent = dayName + ' · 北京时间';
    slider.setAttribute('aria-valuetext', dayName + ' ' + clock);
    const bearing = directionName(radiant.az);
    get('dial-bearing').textContent = bearing + ' ' + Math.round(radiant.az) + '°';
    get('dial-altitude').textContent = Math.round(radiant.alt) + '°';
    get('dial-instruction').textContent = radiant.alt<=0?'此时辐射点在地平线以下，不适合观测该群流星。':'面向' + bearing + '，抬头约' + Math.round(radiant.alt / 10) + '拳，找相邻的北河二、北河三。辐射点靠近北河二。';
    const directions = bearings.map(a => directionName(a) + '（' + (Math.round(a) % 360) + '°）');
    get('dial-gaze').textContent = directions.length
      ? '仰头约 40°，可看' + directions.join('或') + '。选更暗、更开阔的一侧。'
      : '当前没有标出观看天区。拖动时间滑块，查看今晚辐射点能否升起。';
    const timelineX = 45 + (180 + minutes) / 660 * 282;
    get('night-cursor').setAttribute('d', 'M' + timelineX + ' 10V96');
    const [altitudeX, altitudeY] = altitudePoint(minutes, radiant.alt);
    get('altitude-cursor').setAttribute('d', 'M' + altitudeX + ' 16V118');
    const altitudeMarker = get('altitude-marker');
    altitudeMarker.setAttribute('cx', altitudeX);
    altitudeMarker.setAttribute('cy', altitudeY);
    get('altitude-readout').value = day + ' 日 ' + clock + ' · ' + Math.round(radiant.alt) + '°';
  }

  let timer;
  function pause() {
    window.clearInterval(timer);
    timer = undefined;
    play.textContent = '播放一夜';
    play.setAttribute('aria-pressed', 'false');
  }
  play.addEventListener('click', () => {
    if (timer !== undefined) { pause(); return; }
    if (Number(slider.value) === 480) slider.value = '0';
    render();
    play.textContent = '暂停播放';
    play.setAttribute('aria-pressed', 'true');
    timer = window.setInterval(() => {
      slider.stepUp();
      render();
      if (Number(slider.value) >= 480) pause();
    }, 160);
  });
  slider.addEventListener('input', () => { pause(); render(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  window.StarSite.subscribe(site=>{latitude=site.lat*rad;longitude=site.lon;updateTracks();updateNight();updateTable();render();});
})();
