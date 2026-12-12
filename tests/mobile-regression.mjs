// Browser regression for the five chapter guide, at both hosting path shapes.
// npm install --no-save --no-package-lock playwright-core@1.51.1
// CHROME_PATH=/usr/bin/google-chrome node tests/mobile-regression.mjs
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=process.cwd();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};
const server=createServer(async(req,res)=>{
  try {
    let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/Stars(?=\/|$)/,'');
    if(path==='/'||!path)path='/index.html';
    let file=resolve(root,'.'+path);
    if(!file.startsWith(root+'/'))throw Error('invalid path');
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(data);
  }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
const results=[];
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox'],headless:true});
  for(const width of [360,390]){
    const context=await browser.newContext({viewport:{width,height:width===360?800:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    // Explicitly reject geolocation to make fallback deterministic.
    await context.addInitScript(()=>Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(_ok,fail){fail({code:1,message:'test denied'});}}}));
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const base=origin+(width===360?'/Stars/':'/');
    const go=async(hash)=>{await page.goto(base+'index.html'+hash);await page.waitForFunction(()=>!!window.StarSite);};
    const noOverflow=async(label)=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' horizontal overflow');
    const value=async(sel)=>page.locator(sel).inputValue();
    await go('#seasons');
    assert.equal(await page.locator('[data-site-name]').first().textContent(),'北京');
    assert.equal(await page.locator('#seasons .viz-rail').count(),1);
    assert.equal(await page.locator('.season-orbit-rail button').count(),5);
    const seasonRail=await page.locator('.season-orbit-linked').evaluate(g=>{const v=g.querySelector('.season-views').getBoundingClientRect(),r=g.querySelector('.season-orbit-rail').getBoundingClientRect();return {right:r.left>=v.right-1,centerDelta:Math.abs(r.top+r.height/2-v.top-v.height/2),position:getComputedStyle(g.querySelector('.season-orbit-rail')).position,writing:getComputedStyle(g.querySelector('button')).writingMode};});
    assert.ok(seasonRail.right&&seasonRail.centerDelta<2&&seasonRail.position==='static'&&seasonRail.writing==='vertical-rl',JSON.stringify(seasonRail));
    await page.locator('.season-orbit-rail [data-season-day="79"]').click();
    assert.equal(await value('#season-date'),'79');
    await page.locator('.season-orbit-rail [data-season-day="172"]').click();
    assert.equal(await value('#season-date'),'172');
    console.log('Season rail '+JSON.stringify({width,...seasonRail}));
    assert.ok(await page.locator('#season-play').isVisible());
    assert.equal(await page.locator('#sg-summer').textContent(),'73.54°');
    assert.equal(await page.locator('#sg-winter').textContent(),'26.66°');
    await noOverflow('seasons');
    await page.locator('#seasons .chapter-next').click();await page.waitForFunction(()=>location.hash==='#night-sky');
    assert.ok(await page.locator('#night-sky').isVisible());
    assert.equal(await page.locator('#night-sky [data-rate-forecast]').count(),0);
    assert.equal(await page.locator('#observations [data-rate-forecast]').count(),1);
    await page.locator('#night-daily [data-night-lat="90"]').click();
    assert.equal(await page.locator('#night-lat-value').textContent(),'90.00° N');
    await page.locator('#night-length [data-night-default]').click();
    assert.equal(await page.locator('#night-lat-value').textContent(),'39.90° N');
    assert.equal(await page.locator('#night-length-lat-value').textContent(),'39.90° N');
    await noOverflow('night');
    await go('#meteors');assert.ok(await page.locator('#meteors').isVisible());await noOverflow('meteors');
    await go('#photo');await page.locator('[data-ph-clock="7200"]').click();
    assert.match(await page.locator('#ph-day-frames').textContent(),/1,438/);
    assert.match(await page.locator('#ph-night-frames').textContent(),/342/);
    assert.equal(await page.locator('#ph-day-accum').textContent(),'累计曝光 14.38 秒');
    assert.equal(await page.locator('#ph-night-accum').textContent(),'累计曝光 1 小时 54 分');
    const photo=await page.locator('#photo-live-group').evaluate(g=>{
      const box=g.getBoundingClientRect(),rail=g.querySelector('.viz-rail').getBoundingClientRect(),body=g.querySelector('.viz-body').getBoundingClientRect();
      return {height:box.height,centerDelta:Math.abs(rail.top+rail.height/2-body.top-body.height/2),available:innerHeight-(document.querySelector('.topnav')?.getBoundingClientRect().height||0),axes:['ph-day-track','ph-day-zoom','ph-night-track','ph-night-zoom'].map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return {id,width:r.width,height:r.height}})};
    });
    assert.ok(photo.centerDelta<3,'photo control rail not centered');
    assert.ok(photo.axes.every(x=>x.height>25&&x.width>0),'hidden or overcompressed exposure axis');
    assert.ok(photo.height<=photo.available+1,'photo group exceeds available portrait viewport '+JSON.stringify(photo));
    await page.locator('#ph-night-gap').evaluate(e=>{e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.match(await page.locator('#ph-night-frames').textContent(),/360/);
    assert.equal(await page.locator('#ph-night-accum').textContent(),'累计曝光 2 小时');
    await page.locator('#ph-reset').click();assert.match(await page.locator('#ph-night-frames').textContent(),/342/);
    await noOverflow('photo');
    await go('#geminids-current-forecast');assert.ok(await page.locator('#geminids-current-forecast').isVisible());
    assert.equal(await page.locator('#event-rate-time').getAttribute('min'),'1200');
    assert.equal(await page.locator('#event-rate-time').getAttribute('max'),'1680');
    assert.equal(await value('#event-rate-time'),'1320');
    assert.equal(await page.locator('#event-rate-alt').textContent(),'40.0°');
    await page.locator('#geminids-current-forecast [data-rate-window="all"]').click();
    assert.equal(await page.locator('#event-rate-time').getAttribute('max'),'7200');
    await page.locator('#geminids-current-forecast [data-rate-window="tonight"]').click();
    assert.equal(await page.locator('#event-rate-time').getAttribute('max'),'1680');
    await noOverflow('observations');
    await page.goto(base+'observations/2026-geminids.html#brief');
    await page.waitForFunction(()=>document.querySelector('#sky-clock').value==='22:00');
    assert.equal(await page.locator('[data-sky-play]').count(),2);
    await page.locator('#sky-time-alt').evaluate(e=>{e.value='240';e.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await value('#sky-time'),'240');assert.equal(await page.locator('#sky-clock').textContent(),'00:00');
    await page.locator('#sky-play-alt').click();
    assert.equal(await page.locator('#sky-play').getAttribute('aria-pressed'),'true');
    await page.locator('#sky-play-alt').click();
    assert.equal(await page.locator('#sky-play').getAttribute('aria-pressed'),'false');
    assert.equal(await page.locator('#event-rate-time').getAttribute('max'),'1680');
    assert.ok(await page.locator('#gaze-area').getAttribute('d'));
    await noOverflow('detail');
    assert.deepEqual(errors,[],'runtime errors');
    results.push({width,path:base.slice(origin.length),photo,checks:'chapters, anchors, Beijing fallback, reset, exposure, forecast, linked sliders, no runtime errors'});
    console.log(JSON.stringify(results.at(-1)));
    await context.close();
  }
  const context=await browser.newContext({viewport:{width:390,height:844},geolocation:{latitude:-33.86,longitude:151.2},permissions:['geolocation']});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/Stars/index.html#night-sky');
  await page.waitForFunction(()=>window.StarSite?.current.located===true);
  assert.equal(await page.locator('#night-lat-value').textContent(),'33.86° S');
  assert.equal(await page.locator('#night-season-name').textContent(),'南半球夏至');
  await page.locator('#night-daily [data-night-lat="90"]').click();
  await page.locator('#night-length [data-night-default]').click();
  assert.equal(await page.locator('#night-lat-value').textContent(),'33.86° S');
  await page.goto(origin+'/Stars/index.html#seasons');await page.waitForFunction(()=>window.StarSite?.current.located);
  assert.equal(await page.locator('#sg-summer').textContent(),'79.58°');
  assert.equal(await page.locator('#sg-winter').textContent(),'32.70°');
  await context.setGeolocation({latitude:-89.9,longitude:0});
  await page.goto(origin+'/Stars/index.html#geminids-current-forecast');
  await page.locator('[data-site-locate]').first().click();
  await page.waitForFunction(()=>window.StarSite?.current.located&&Math.abs(window.StarSite.current.lat+89.9)<.001);
  assert.match(await page.locator('#event-rate-best').textContent(),/不具备本模型设定的观测条件/);
  assert.deepEqual(errors,[]);
  results.push({location:'南半球、恢复当前位置、无有效窗口',status:'PASS'});
  console.log(JSON.stringify(results,null,2));
  await context.close();
} finally {
  await browser?.close();
  await new Promise(r=>server.close(r));
}
