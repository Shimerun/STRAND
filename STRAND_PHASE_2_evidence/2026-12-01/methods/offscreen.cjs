
const { chromium }=require(require('node:path').join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const {writeFileSync}=require('node:fs');
const [phase='before',port='4410']=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 await c.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',r=>r.fulfill({body:''}));
 const p=await c.newPage();
 await p.addInitScript(()=>{
   const counts=window.sceneDraw={clear:0,drawElements:0};
   function count(name){const native=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...a){counts[name]++;return Reflect.apply(native,this,a)};}
   count('clear');count('drawElements');
 });
 const errors=[];p.on('pageerror',e=>errors.push(e.stack?.split('\n').slice(0,2).join(' ')??e.message));
 await p.goto('http://127.0.0.1:'+port+'/');
 await p.waitForFunction(()=>[...document.querySelectorAll('.scissors-layer')].some(e=>e.querySelector('canvas')&&Number(getComputedStyle(e).opacity)>.9&&getComputedStyle(e).visibility==='visible'),undefined,{timeout:9500});
 const result=await p.evaluate(async()=>{
   const y=document.querySelector('#contacts').getBoundingClientRect().top+scrollY-100;
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   scrollTo(0,y);
   await wait(1600);
   const before={...sceneDraw};
   for(let i=1;i<=20;i++){scrollTo(0,y+i*12);await wait(19);}
   await wait(390);
   return {y0:y,y1:scrollY,clear:sceneDraw.clear-before.clear,draws:sceneDraw.drawElements-before.drawElements,
     opacity:[...document.querySelectorAll('.scissors-layer')].map(e=>getComputedStyle(e).opacity)};
 });
 writeFileSync(__dirname+'/offscreen-'+phase+'.json',JSON.stringify({...result,errors},null,2));
 console.log(phase,JSON.stringify({...result,errors}));
 } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

