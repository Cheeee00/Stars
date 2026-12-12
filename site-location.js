(()=>{'use strict';
const fallback=Object.freeze({name:'北京',lat:39.90,lon:116.40,located:false});
let site=fallback,pending=false,attempted=false;const listeners=new Set();
const coord=(v,p,n)=>Math.abs(v).toFixed(2)+'° '+(v<0?n:p);
function publish(){document.querySelectorAll('[data-site-name]').forEach(e=>e.textContent=site.name);document.querySelectorAll('[data-site-coords]').forEach(e=>e.textContent=coord(site.lat,'N','S')+' · '+coord(site.lon,'E','W'));for(const fn of listeners)fn(site);}
function status(t){document.querySelectorAll('[data-site-status]').forEach(e=>e.textContent=t);}
function locate(force=false){if(pending||(!force&&attempted))return;attempted=true;if(!window.isSecureContext||!navigator.geolocation){status('定位不可用，使用默认北京。');return;}pending=true;status('正在获取当前位置…');const fail=()=>{pending=false;status('未获得位置，使用'+site.name+'。');};try{navigator.geolocation.getCurrentPosition(p=>{pending=false;const {latitude,longitude}=p.coords;if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180){fail();return;}site=Object.freeze({name:'当前位置',lat:latitude,lon:longitude,located:true});publish();status('已使用当前位置。位置仅用于本地计算。');},fail,{enableHighAccuracy:false,timeout:10000,maximumAge:0});}catch(e){fail();}}
window.StarSite={get current(){return site;},subscribe(fn){listeners.add(fn);fn(site);return()=>listeners.delete(fn);},locate:()=>locate(true),coord};
document.addEventListener('DOMContentLoaded',()=>{publish();document.querySelectorAll('[data-site-locate]').forEach(b=>b.addEventListener('click',()=>locate(true)));locate();});
})();