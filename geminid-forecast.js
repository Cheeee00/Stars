(() => {
    const roots=document.querySelectorAll('[data-rate-forecast]');
  for(const root of roots){
    const prefix=root.dataset.rateForecast;
    const $=id=>root.querySelector('#'+prefix+id), r=Math.PI/180, eps=23.44*r;
    let from=0,to=7200;
    const start=Date.UTC(2026,11,11,16), peak=Date.UTC(2026,11,14,14), newMoon=Date.UTC(2026,11,9,0,51);
    const norm=v=>(v%360+360)%360, clip=v=>Math.max(-1,Math.min(1,v));
    const eq=L=>[norm(Math.atan2(Math.cos(eps)*Math.sin(L*r),Math.cos(L*r))/r),Math.asin(Math.sin(eps)*Math.sin(L*r))/r];
    const altitude=(ra,dec,lst,lat)=>Math.asin(clip(Math.sin(lat*r)*Math.sin(dec*r)+Math.cos(lat*r)*Math.cos(dec*r)*Math.cos((lst-ra)*r)))/r;
    function sample(min){
      const ms=start+min*60000, d=(ms-Date.UTC(2000,0,1,12))/86400000;
      const {lat,lon}=window.StarSite.current;
      const lst=norm(280.46061837+360.98564736629*d+lon);
      const L=norm(280.46+.9856474*d+1.915*Math.sin((357.528+.9856003*d)*r)+.020*Math.sin(2*(357.528+.9856003*d)*r));
      const sun=eq(L),elong=360*(ms-newMoon)/86400000/29.53059,moon=eq(L+elong);
      const sh=altitude(...sun,lst,lat),mh=altitude(...moon,lst,lat),h=altitude(112,33,lst,lat);
      const delta=(ms-peak)/86400000,zhr=150*Math.pow(10,-Math.abs(delta)*(delta<0?.32:.90));
      const lm=mh>0?Math.min(+$('rate-lm').value,+$('rate-moon-lm').value):+$('rate-lm').value;
      const visible=sh<=-18?zhr*Math.max(0,Math.sin(h*r))/Math.pow(2.6,6.5-lm):0;
      return {min,h,sh,mh,zhr,visible};
    }
    const date=min=>{const t=new Date(start+min*60000+8*3600000);return (t.getUTCMonth()+1)+'月'+t.getUTCDate()+'日 '+String(t.getUTCHours()).padStart(2,'0')+':'+String(t.getUTCMinutes()).padStart(2,'0');};
    const X=m=>39+(m-from)/(to-from)*343,Y=v=>252-v/150*226,A=v=>252-Math.max(0,v)/90*226;
    const line=(x1,y1,x2,y2,c,w=1,extra='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'" '+extra+'/>';
    const label=(x,y,t,c='#a9bbc9',align='start',size=10)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="'+align+'" font-size="'+size+'">'+t+'</text>';
    const rect=(x,y,w,h,c,o)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>';
    let points=[];
    function draw(){
      $('rate-lm-label').value=(+$('rate-lm').value).toFixed(1);$('rate-moon-lm-label').value=(+$('rate-moon-lm').value).toFixed(1);
      points=Array.from({length:(to-from)/15+1},(_,i)=>sample(from+i*15));
      let svg=rect(0,0,420,300,'#0b1828',1);
      for(let i=0;i<points.length-1;i++){const p=points[i];if(p.sh>-18)svg+=rect(X(p.min),26,X(p.min+15)-X(p.min)+.15,226,'#d6d4d0',p.sh>0?.19:.08);else if(p.mh>0)svg+=rect(X(p.min),26,X(p.min+15)-X(p.min)+.15,226,'#9c9cc0',.23);}
      const lo=Math.max(from,1200),hi=Math.min(to,1680);
      if(hi>lo)svg+=rect(X(lo),26,X(hi)-X(lo),226,'#70acd7',.14);
      for(const v of [0,30,60,90,120,150])svg+=line(39,Y(v),382,Y(v),'#7991a6',.6,'stroke-dasharray="3 3" opacity=".55"')+label(34,Y(v)+3,v,'#a9bbc9','end');
      for(const h of [0,30,60,90])svg+=label(386,A(h)+3,h+'°','#e8af85');
      const tickStep=from===0?1440:120;
      for(let t=from;t<=to;t+=tickStep){const x=X(t);svg+=line(x,26,x,252,'#7991a6',.6,'stroke-dasharray="3 3" opacity=".55"')+label(x,269,from===0?'12-'+(12+t/1440):date(t).slice(-5),'#a9bbc9',t===from?'start':t===to?'end':'middle',9);}
      svg+=label(39,16,'颗/小时')+label(382,16,'高度','#e8af85','end');
      const poly=(key,y,c,w,extra='')=>'<polyline points="'+points.map(p=>X(p.min).toFixed(2)+','+y(p[key]).toFixed(2)).join(' ')+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linejoin="round" '+extra+'/>';
      svg+=poly('zhr',Y,'#aab7c6',1.1,'stroke-dasharray="4 4" opacity=".8"')+poly('h',A,'#e8af85',1.9)+poly('visible',Y,'#90d4bd',2.3);
      svg+=label(210,289,'北京时间 · 2026 年 12 月','#a9bbc9','middle');
      $('rate-forecast-svg').innerHTML=svg+'<g id="'+prefix+'rate-cursor"></g>';
      const best=points.reduce((a,b)=>b.visible>a.visible?b:a);
      $('rate-best').textContent=(from===0?'多日范围模型峰值：':'本次观测窗口模型峰值：')+date(best.min)+'，约 '+Math.round(best.visible)+' 颗/小时（假设晴空）。';
      update();
    }
    function update(){
      const t=+$('rate-time').value,p=sample(t);
      $('rate-time-label').value=date(t);$('rate-alt').value=p.h.toFixed(1)+'°';$('rate-zhr').value=Math.round(p.zhr);
      $('rate-visible').value=Math.round(p.visible)+' 颗';$('rate-sun-moon').value=p.sh.toFixed(0)+'° / '+p.mh.toFixed(0)+'°';
      $('rate-cursor').innerHTML=line(X(t),26,X(t),252,'#fff1cb',1.1,'stroke-dasharray="3 3"')+'<circle cx="'+X(t)+'" cy="'+Y(p.visible)+'" r="3.4" fill="#90d4bd"/><circle cx="'+X(t)+'" cy="'+A(p.h)+'" r="3" fill="#e8af85"/>';
    }
    for(const id of ['rate-lm','rate-moon-lm'])$(id).addEventListener('input',draw);
    $('rate-time').addEventListener('input',update);
    function setWindow(tonight){
      from=tonight?1200:0;to=tonight?1680:7200;
      const input=$('rate-time');input.min=from;input.max=to;input.value=Math.max(from,Math.min(to,+input.value));
      root.querySelectorAll('[data-rate-window]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.rateWindow==='tonight')===tonight)));
      draw();
    }
    root.querySelectorAll('[data-rate-window]').forEach(b=>b.addEventListener('click',()=>setWindow(b.dataset.rateWindow==='tonight')));
    window.StarSite.subscribe(()=>draw());
  }
})();
