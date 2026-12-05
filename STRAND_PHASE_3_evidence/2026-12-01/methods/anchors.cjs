const assert=require('node:assert/strict');
const {mkdirSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const {chromium,webkit,firefox}=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const [engine='chrome',port='4423']=process.argv.slice(2);
const origin='http://127.0.0.1:'+port+'/';
const sections=['top','about','services','team','works','reviews','booking','contacts'];
const output=join(__dirname,'qa-anchors');
mkdirSync(output,{recursive:true});
(async()=>{
 const b=await ({chrome:chromium,webkit,firefox}[engine]).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});
 try {
  const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:engine!=='firefox',hasTouch:true,locale:'uk-UA',timezoneId:'Europe/Kyiv'});
  await c.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',r=>r.fulfill({status:204}));
  const p=await c.newPage(),failures=[],data=[];
  p.on('pageerror',e=>failures.push(e.message));
  for(const id of sections){
   let start;
   const gate=new Promise(resolve=>{start=resolve;});
   await c.route('**/assets/index-*.js',async route=>{await gate;await route.continue();});
   await p.goto(origin+'?anchor='+id+'#'+id,{waitUntil:'commit'});
   await p.locator('main[data-initial-hero] h1').waitFor();
   await p.evaluate(()=>{window.beforeHeading=document.querySelector('h1');});
   start();
   await p.waitForFunction(id=>document.activeElement.id===id,id,{timeout:10000});
   const section=await p.evaluate(id=>{
    const el=document.getElementById(id),sameHeading=window.beforeHeading===document.querySelector('h1');
    return {id,focus:document.activeElement.id,hash:location.hash,y:scrollY,docTop:el.getBoundingClientRect().top,sameHeading,headings:document.querySelectorAll('h1').length};
   },id);
   data.push(section);
   await c.unroute('**/assets/index-*.js');
   assert.equal(section.sameHeading,true);
   assert.equal(section.headings,1);
   assert.ok(Math.abs(section.docTop-(id==='about'||id==='top'?0:72))<2.5,JSON.stringify(section));
  }
  assert.deepEqual(failures,[]);
  writeFileSync(join(output,engine+'.json'),JSON.stringify({browser:b.version(),data,errors:failures},null,2));
  console.log(engine,'OK',data.map(({id,docTop})=>id+'='+Math.round(docTop)).join(', '));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});