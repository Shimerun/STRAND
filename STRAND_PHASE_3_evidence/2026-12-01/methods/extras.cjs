
const assert = require('node:assert/strict');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium, devices } = require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const base = 'http://127.0.0.1:';
const file = key => join(__dirname, 'evidence', key);
const wait = ms=>new Promise(r=>setTimeout(r,ms));
async function makeContext(b, mobile = true, w = 390, h = 844, dpr = 2) {
  const device=devices['Pixel 7'];
  const options = mobile ? { ...device, deviceScaleFactor:dpr,viewport:{width:w,height:h} } : {viewport:{width:w,height:h},deviceScaleFactor:1};
  const c=await b.newContext({...options,locale:'uk-UA',timezoneId:'Europe/Kyiv'});
  await c.route(u=>['http:','https:'].includes(u.protocol) && u.hostname !== '127.0.0.1',r=>r.fulfill({contentType:'text/html',body:'<title>Local fixture</title>'}));
  return c;
}
async function swipe(p,cdp,start,end){
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:start[0],y:start[1]}]});
  for(let i=1;i<=12;i++){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start[0]+(end[0]-start[0])*i/12,y:start[1]+(end[1]-start[1])*i/12}]});
    await wait(15);
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForTimeout(450);
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling']});
 const data={};
 const run=async (key,fn)=>{try{data[key]=await fn();}catch(e){data[key]={error:e.message};}writeFileSync(file('extras.json'),JSON.stringify(data,null,2));console.log(key,JSON.stringify(data[key]));};
 try {
 for(const [phase,port] of [['baseline',4420],['verified',4423]]){
  const url=base+port+'/';
  await run('portrait and tablet '+phase,async()=>{
    const results=[];
    for(const [w,h] of [[390,844],[1180,820]]){
      const c=await makeContext(b,true,w,h),p=await c.newPage();
      await p.goto(url);
      await p.locator('#team img').first().scrollIntoViewIfNeeded();
      await p.waitForTimeout(2500);
      results.push(await p.evaluate(()=>({
        viewport:[innerWidth,innerHeight], mouse: matchMedia('(hover:hover) and (pointer:fine)').matches,
        portrait:document.querySelector('#team img').currentSrc?.split('/').pop(),
        model:performance.getEntriesByType('resource').filter(x=>x.name.includes('.glb')).map(x=>[x.name.split('/').pop(),x.encodedBodySize]),
      })));
      await c.close();
    }
    return results;
  });
  await run('desktop interaction '+phase,async()=>{
    const c=await makeContext(b,false,1440,900),p=await c.newPage();
    await p.goto(url);
    await p.waitForFunction(()=>Number(document.querySelector('.scissors-layer canvas')?.closest('.scissors-layer').style.opacity)>0.9, {timeout:8500});
    await p.screenshot({path:file(phase+'-chrome-desktop-3d.jpg'),type:'jpeg',quality:80});
    await p.locator('header nav a[href="#services"]').click();
    await p.waitForTimeout(1700);
    const desktop=await p.evaluate(()=>({hash:location.hash,active:document.activeElement.id,top:Math.round(document.querySelector('#services').getBoundingClientRect().top),lenis:document.documentElement.classList.contains('lenis'),cursor:!!document.querySelector('.dot-trail-canvas,canvas')}));
    const opener=p.locator('#team [aria-haspopup=dialog]').first();
    await opener.click();await p.locator('[role=dialog]').waitFor();
    const overflow=await p.evaluate(()=>getComputedStyle(document.documentElement).overflowY);
    await p.keyboard.press('Escape');await p.locator('[role=dialog]').waitFor({state:'detached'});
    const restored=await opener.evaluate(e=>document.activeElement===e);
    await c.close();
    return {...desktop,overflow,restored};
  });
 }
 const url=base+4423+'/';
 await run('touch horizontal and hold',async()=>{
  const c=await makeContext(b),p=await c.newPage();await p.goto(url);
  const cdp=await c.newCDPSession(p);
  await p.locator('#team > div:nth-child(2)').scrollIntoViewIfNeeded();
  const row=p.locator('#team ul').first();
  await row.scrollIntoViewIfNeeded(); await p.waitForTimeout(450);
  const r=await row.boundingBox();
  const y=Math.min(730,Math.max(130,r.y+r.height/2));
  const t0=await row.evaluate(e=>e.scrollLeft);
  await swipe(p,cdp,[300,y],[80,y]);
  const t1=await row.evaluate(e=>e.scrollLeft);
  await p.locator('#works').evaluate(e=>window.scrollTo(0,e.offsetTop-72));await p.waitForTimeout(500);
  await p.getByRole('button',{name:/До сітки/}).tap();
  await p.locator('#works-grid button').first().tap();
  await p.locator('[role=dialog]').waitFor();
  await p.waitForTimeout(550);
  const count=p.locator('[role=dialog] > div p').first();
  const s0=await count.innerText();
  await swipe(p,cdp,[315,413],[72,413]);
  const s1=await count.innerText();
  await p.keyboard.press('Escape');await p.locator('[role=dialog]').waitFor({state:'detached'});
  const m=await p.getByRole('button',{name:'Меню',exact:true}).boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:m.x+m.width/2,y:m.y+m.height/2}]});
  await p.waitForTimeout(650);
  const held=await p.locator('#mobile-menu').count();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForTimeout(650);
  const released=await p.locator('#mobile-menu').count();
  await c.close();
  return {teamScroll:[t0,t1],lightboxSlide:[s0,s1],menuDuringHold:held,menuAfterRelease:released};
 });
 await run('no WebGL2',async()=>{
  const c=await makeContext(b),p=await c.newPage();
  await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:Reflect.apply(original,this,[type,...args]);
    };
  });
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);
  await p.waitForTimeout(1600);
  const state=await p.evaluate(()=>({
    canvas:document.querySelectorAll('.scissors-layer canvas').length,svg:document.querySelectorAll('.scissors-layer svg').length,
    imports:performance.getEntriesByType('resource').filter(x=>/three.module|scissors-mobile\.glb/.test(x.name)).length,
    heading:document.querySelector('main h1')?.textContent,
  }));
  assert.equal(state.svg,1);assert.equal(state.imports,0);assert.deepEqual(errors,[]);
  await p.screenshot({path:file('verified-chrome-svg-fallback.jpg'),type:'jpeg',quality:80});
  await c.close();
  return {...state,errors};
 });
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

