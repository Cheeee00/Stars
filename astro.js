// Shared low-precision teaching ephemeris. All absolute times are Unix milliseconds (UTC).
(()=>{'use strict';
 const r=Math.PI/180, day=86400000, epoch=Date.UTC(2000,0,1,12), eps=23.44*r;
 const norm=x=>(x%360+360)%360,clip=x=>Math.max(-1,Math.min(1,x));
 function ground(ra,dec,ms,site){
   const p=site.lat*r,d=dec*r,H=norm(280.46061837+360.98564736629*(ms-epoch)/day+site.lon-ra)*r;
   return {alt:Math.asin(clip(Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos(H)))/r,
    az:norm(Math.atan2(-Math.sin(H),Math.tan(d)*Math.cos(p)-Math.sin(p)*Math.cos(H))/r)};
 }
 // IMO 2026 Table 6: Dec 10 RA 108°, Dec 15 RA 113°, declination +33°.
 // Linear approximation, extrapolated to Dec 17 for the teaching overview.
 const radiantRA=ms=>108+(ms-Date.UTC(2026,11,10))/day;
 const radiant=(ms,site)=>ground(radiantRA(ms),33,ms,site);
 const eq=L=>[norm(Math.atan2(Math.cos(eps)*Math.sin(L*r),Math.cos(L*r))/r),Math.asin(Math.sin(eps)*Math.sin(L*r))/r];
 function sky(ms,site){
   const d=(ms-epoch)/day,L=norm(280.46+.9856474*d+1.915*Math.sin((357.528+.9856003*d)*r)+.020*Math.sin(2*(357.528+.9856003*d)*r));
   const elong=360*(ms-Date.UTC(2026,11,9,0,51))/day/29.53059;
   return {sun:ground(...eq(L),ms,site),moon:ground(...eq(L+elong),ms,site)};
 }
 window.StarAstro=Object.freeze({ground,radiant,radiantRA,sky});
})();
