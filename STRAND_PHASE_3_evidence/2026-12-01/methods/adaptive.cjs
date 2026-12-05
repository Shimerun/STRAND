const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(path.join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const base='http://127.0.0.1:4423/';
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await c.route(u=>u.hostname!=='127.0.0.1',r=>r.fulfill({status:204}));
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
   window.slowFrames=false;
   window.requestAnimationFrame=fn=>window.slowFrames?-setTimeout(()=>fn(performance.now()),46):raf(fn);
   window.cancelAnimationFrame=id=>id<0?clearTimeout(-id):cancel(id);
   window.gpuCounters={clear:0};
   const clear=WebGL2RenderingContext.prototype.clear;
   WebGL2RenderingContext.prototype.clear=function(...args){gpuCounters.clear++;return clear.apply(this,args);};
   window.testHidden=false;
   const nativeHidden=Object.getOwnPropertyDescriptor(Document.prototype,'hidden').get;
   Object.defineProperty(document,'hidden',{get:()=>window.testHidden||nativeHidden.call(document)});
  });
  await p.goto(base);
  await p.waitForFunction(()=>Number(document.querySelector('.scissors-layer canvas')?.closest('.scissors-layer').style.opacity)>.8,null,{timeout:12000});
  const counts=await p.evaluate(async()=>{
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
   const begin=gpuCounters.clear;
   scrollTo({top:120,behavior:'instant'});
   await wait(180);
   const visible=gpuCounters.clear-begin;
   window.testHidden=true;
   document.dispatchEvent(new Event('visibilitychange'));
   await wait(130);
   const stop=gpuCounters.clear;
   for(const y of [180,210,250,310,200]){scrollTo({top:y,behavior:'instant'});await wait(55);}
   const hidden=gpuCounters.clear-stop;
   window.testHidden=false;
   document.dispatchEvent(new Event('visibilitychange'));
   await wait(330);
   return {visible,hidden,resume:gpuCounters.clear-stop-hidden};
  });
  assert.ok(counts.visible>0&&counts.hidden===0&&counts.resume>0);
  const sequence=await p.evaluate(async()=>{
   const events=[];
   const sleep=(ms)=>new Promise(resolve=>setTimeout(resolve,ms));
   const pin=document.getElementById('top').offsetHeight-document.querySelector('[data-hero-frame]').offsetHeight;
   const begin=performance.now();
   window.slowFrames=true;
   for(let i=0;i<620;i++){
    scrollTo({top:(.14+.4*(i%50)/50)*pin,behavior:'instant'});
    const canvas=document.querySelector('.scissors-layer canvas');
    const dpr=canvas ? Math.round(canvas.width/canvas.clientWidth*100)/100 : null;
    if(!events.length||events.at(-1).dpr!==dpr) events.push({dpr,ms:Math.round(performance.now()-begin),svg:!!document.querySelector('.scissors-layer svg')});
    if(!canvas)break;
    await sleep(43);
   }
   window.slowFrames=false;
   return events;
  });
  assert.equal(sequence[0].dpr,1.25);
  assert.ok(sequence.some(v=>v.dpr===1));
  assert.equal(sequence.at(-1).dpr,null);
  assert.equal(sequence.at(-1).svg,true);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(__dirname,'adaptive.json'),JSON.stringify({counts,sequence,errors},null,2));
  console.log(JSON.stringify({counts,sequence,errors}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});