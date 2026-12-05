
const { chromium } = require(require('node:path').join(process.env.LOCALAPPDATA, 'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const { mkdirSync, writeFileSync } = require('node:fs');
const { join }=require('node:path');
const {gzipSync}=require('node:zlib');
const [phase='before', port='4420', count='5', mode='paired'] = process.argv.slice(2);
const dir=join(__dirname,'perf',phase);
mkdirSync(dir,{recursive:true});
const origin='http://127.0.0.1:'+port;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.max(0, Math.ceil(values.length*p)-1)] ?? null;

async function installPageSampling(p) {
 await p.addInitScript(() => {
   const entries = { paint:[], lcp:[], events:[], long:[], layout:[] };
   window.audit = entries;
   const watch=(type,key,select)=>{
     if(PerformanceObserver.supportedEntryTypes.includes(type)) new PerformanceObserver(list=>{
       entries[key].push(...list.getEntries().map(select));
     }).observe({type,buffered:true,durationThreshold:16});
   };
   watch('paint','paint',e=>[e.name,e.startTime]);
   watch('largest-contentful-paint','lcp',e=>[e.startTime,e.size,e.element?.tagName,e.element?.id,e.url]);
   watch('event','events',e=>[e.name,e.duration,e.interactionId,e.processingStart-e.startTime,e.processingEnd-e.processingStart]);
   watch('longtask','long',e=>[e.startTime,e.duration]);
   watch('layout-shift','layout',e=>[e.startTime,e.value,e.hadRecentInput]);
 });
}
async function instrument(p){
 await p.addInitScript(()=>{
  const info=window.gpuAudit=[];
  const measured=(group,fn,where)=>{
    const original=group[fn]; if(typeof original!=='function')return;
    group[fn]=function(...args){
      const start=performance.now();
      try {return Reflect.apply(original,this,args);}
      finally {const elapsed=performance.now()-start;
        if(elapsed>=1 || fn==='getContext') info.push([where,fn,start,elapsed,fn==='getContext'?args[0]:undefined]);
      }
    };
  };
  measured(HTMLCanvasElement.prototype,'getContext','canvas');
  if(window.WebGL2RenderingContext){
    for(const name of ['compileShader','linkProgram','getProgramParameter','getShaderParameter','getUniformLocation','texImage2D','texSubImage2D','texStorage2D','bufferData','generateMipmap','drawElements','drawElementsInstanced','getActiveUniform','getActiveAttrib']) measured(WebGL2RenderingContext.prototype,name,'webgl');
  }
 });
}
async function record(cdp){
 await cdp.send('Tracing.start',{transferMode:'ReturnAsStream',categories:'devtools.timeline,blink.user_timing,loading,cc,gpu,v8,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame,disabled-by-default-v8.cpu_profiler'});
 return async path=>{
  const complete=new Promise(r=>cdp.once('Tracing.tracingComplete',r));
  await cdp.send('Tracing.end');
  const {stream}=await complete;
  const pieces=[];
  for(;;){
   const part=await cdp.send('IO.read',{handle:stream});
   pieces.push(Buffer.from(part.data,part.base64Encoded?'base64':'utf8'));
   if(part.eof)break;
  }
  await cdp.send('IO.close',{handle:stream});
  writeFileSync(path,gzipSync(Buffer.concat(pieces),{level:3}));
 };
}
async function loading(p, target) {
 const start=Date.now();
 await p.goto(target,{waitUntil:'domcontentloaded'});
 await p.locator('h1').first().waitFor();
 await p.waitForTimeout(Math.max(0,6000-(Date.now()-start)));
 return p.evaluate(()=>{
   const nav=performance.getEntriesByType('navigation')[0];
   const resources=performance.getEntriesByType('resource').map(e=>[
     new URL(e.name).pathname,e.startTime,e.responseEnd,e.transferSize,e.encodedBodySize,e.initiatorType,
   ]);
   const layers=[...document.querySelectorAll('.scissors-layer')].map(e=>[!!e.querySelector('canvas'),getComputedStyle(e).opacity,getComputedStyle(e).visibility]);
   return {react:window.reactSamples, responseStart:nav.responseStart,entries:window.audit,resources,layers,gpu:window.gpuAudit};
 });
}
async function gestures(p,cdp){
 // Same menu/touch gesture sequence as Phase 1. Each sample starts at the warm nav's original top.
 await p.getByRole('button',{name:'Меню',exact:true}).tap();
 await p.waitForTimeout(430);
 await p.keyboard.press('Escape');
 await p.locator('#mobile-menu').waitFor({state:'detached'});
 await p.evaluate(()=>{
   window.auditTouch={deltas:[],stops:[],active:true};
   let prev;
   function tick(t){if(prev!=null) auditTouch.deltas.push(t-prev);prev=t;if(auditTouch.active)requestAnimationFrame(tick);}
   requestAnimationFrame(tick);
 });
 for(const dir of [1,1,1,-1,-1]){
  const from=dir>0?622:312;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:155,y:from}]});
  for(let step=1;step<=10;step++){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:155,y:from-dir*step*27}]});
    await wait(15);
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await wait(125);
 }
 await p.waitForTimeout(280);
 const raw=await p.evaluate(()=>{
    auditTouch.active=false;
    return {deltas:auditTouch.deltas,events:audit.events.filter(r=>r[2]),y:scrollY,gpu:window.gpuAudit};
 });
 return {...raw,frameMedian:percentile(raw.deltas,.5),frameP95:percentile(raw.deltas,.95),maxEvent:Math.max(0,...raw.events.map(e=>e[1]))};
}
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--no-first-run','--disable-background-timer-throttling','--disable-background-networking']});
 try{
  for(let sample=1;sample<=Number(count);sample++){
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,locale:'uk-UA',timezoneId:'Europe/Kyiv'});
   try{
    const p=await context.newPage(), cdp=await context.newCDPSession(p);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs',{urls:['*google.com/maps*','*audit.invalid*']});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:204800,uploadThroughput:93750,connectionType:'cellular3g'});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Performance.enable');
    await installPageSampling(p);
    if(mode==='diagnostic') await instrument(p);
    const trace=mode==='diagnostic'?await record(cdp):null;
    const cold=await loading(p,origin+'/');
    const warm=await loading(p,origin+'/');
    const scroll=await gestures(p,cdp);
    if(trace) await trace(join(dir,mode+'-'+sample+'-trace.json.gz'));
    const out={browser:browser.version(),sample,mode,cold,warm,scroll,errors};
    writeFileSync(join(dir,mode+'-'+sample+'.json'),JSON.stringify(out,null,2));
    console.log(phase,mode,sample,JSON.stringify({lcp:cold.entries.lcp.at(-1),warmLcp:warm.entries.lcp.at(-1),
      coldLong:cold.entries.long.slice().sort((a,b)=>b[1]-a[1]).slice(0,3), frameMedian:scroll.frameMedian,frameP95:scroll.frameP95,
      event:scroll.maxEvent,scroll:scroll.y,layers:cold.layers,errors}));
   }finally{await context.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


