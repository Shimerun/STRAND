const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {gzipSync}=require('node:zlib');
const {chromium}=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const [label,port]=process.argv.slice(2);
const origin='http://127.0.0.1:'+port+'/';
const out=join(__dirname,'animation');
fs.mkdirSync(out,{recursive:true});
const pct=(a,p)=>[...a].sort((x,y)=>x-y)[Math.max(0,Math.ceil(a.length*p)-1)];
const round=x=>Math.round(x*100)/100;
async function getTrace(cdp,file) {
 const complete=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
 await cdp.send('Tracing.end');
 const {stream}=await complete;
 const parts=[];
 for(;;){
  const p=await cdp.send('IO.read',{handle:stream});
  parts.push(Buffer.from(p.data,p.base64Encoded?'base64':'utf8'));
  if(p.eof)break;
 }
 await cdp.send('IO.close',{handle:stream});
 fs.writeFileSync(file,gzipSync(Buffer.concat(parts),{level:3}));
}
async function main(){
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--disable-background-networking','--disable-background-timer-throttling']});
 try{
  const c=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'uk-UA',timezoneId:'Europe/Kyiv'});
  await c.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',r=>r.fulfill({status:204}));
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const trace=window.motionTrace={draw:{clear:0,drawElements:0,drawArrays:0,drawElementsInstanced:0},longFrames:[]};
   for(const name of Object.keys(trace.draw)){
    const base=WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name]=function(...args){trace.draw[name]++;return Reflect.apply(base,this,args);};
   }
   if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
    new PerformanceObserver(list=>{
     for(const f of list.getEntries())trace.longFrames.push({start:f.startTime,duration:f.duration,blocking:f.blockingDuration,style:f.styleAndLayoutStart,scripts:f.scripts.map(s=>[s.sourceURL.split('/').at(-1),s.duration,s.forcedStyleAndLayoutDuration])});
    }).observe({type:'long-animation-frame',buffered:true});
   }
  });
  const cdp=await c.newCDPSession(p);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.goto(origin);
  await p.locator('#contacts').waitFor({state:'attached'});
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForFunction(()=>document.querySelector('.scissors-layer canvas')?.closest('.scissors-layer').style.opacity==='1',null,{timeout:18000});
  const geom=await p.evaluate(()=>{
   const top=e=>e.getBoundingClientRect().top+scrollY;
   const h=document.querySelector('#top');
   const pin=h.offsetHeight-h.querySelector('[data-hero-frame]').offsetHeight;
   const w=document.querySelector('#works .sticky').parentElement;
   const f=document.querySelector('footer').firstElementChild;
   return {hero:[0,pin*.62],about:[pin*.62,pin*.38],works:[top(w),w.offsetHeight-w.firstElementChild.offsetHeight],closing:[top(f),f.offsetHeight-f.firstElementChild.offsetHeight]};
  });
  const measure=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(row=>[row.name,row.value]));
  const result={label,browser:browser.version(),geometry:geom,scenes:[],errors};
  await cdp.send('Tracing.start',{transferMode:'ReturnAsStream',categories:'devtools.timeline,blink.user_timing,cc,gpu,v8,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame'});
  try{
   for(let i=0;i<3;i++){
    for(const [scene,range] of Object.entries(geom)){
     await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),range[0]);
     await p.waitForTimeout(180);
     const start=await measure();
     const data=await p.evaluate(async ({range,scene,i})=>{
      const trace=window.motionTrace;
      const at=performance.now();
      const dr={...trace.draw};
      const samples=[];
      let last=null;
      const direction=[
       [0,1,1050],[1,.28,300],[.28,.57,180],[.57,.57,120],[.57,.85,145],[.85,0,430],
      ];
      performance.mark(scene+'-'+i+'-start');
      for(const [from,to,duration] of direction){
       await new Promise(resolve=>{
        let phaseStart=null;
        function tick(t){
         phaseStart??=t;
         if(last!==null)samples.push(t-last);
         last=t;
         const f=Math.min((t-phaseStart)/duration,1);
         if(from!==to)scrollTo({top:range[0]+range[1]*(from+f*(to-from)),behavior:'instant'});
         if(f===1)resolve();else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
       });
      }
      performance.mark(scene+'-'+i+'-end');
      return {samples,draw:Object.fromEntries(Object.keys(dr).map(k=>[k,trace.draw[k]-dr[k]])),at,until:performance.now()};
     },{range,scene,i});
     const metrics=await measure();
     const frames=await p.evaluate(([from,to])=>motionTrace.longFrames.filter(f=>f.start>=from&&f.start<to),[data.at,data.until]);
     result.scenes.push({scene,pass:i+1,p50:round(pct(data.samples,.5)),p95:round(pct(data.samples,.95)),p99:round(pct(data.samples,.99)),over25:data.samples.filter(x=>x>25).length,longFrames:frames,draw:data.draw,layoutMs:round((metrics.LayoutDuration-start.LayoutDuration)*1000),styleMs:round((metrics.RecalcStyleDuration-start.RecalcStyleDuration)*1000),scriptMs:round((metrics.ScriptDuration-start.ScriptDuration)*1000),heapDelta:metrics.JSHeapUsedSize-start.JSHeapUsedSize,samples:data.samples});
    }
   }
  }finally{await getTrace(cdp,join(out,label+'-trace.json.gz'));}
  fs.writeFileSync(join(out,label+'.json'),JSON.stringify(result,null,2));
  console.log(label,JSON.stringify(result.scenes.map(({scene,pass,p95,over25,layoutMs,draw})=>[scene,pass,p95,over25,layoutMs,draw.clear])));
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});