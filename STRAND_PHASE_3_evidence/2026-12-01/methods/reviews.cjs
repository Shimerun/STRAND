const {chromium,webkit,firefox}=require(require('node:path').join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [port='4431',label='trial']=process.argv.slice(2);
const out={};
(async()=>{
 for(const [name,engine] of Object.entries({chromium,webkit,firefox})){
  const b=await engine.launch({headless:true,...(name==='chromium'?{channel:'chrome'}:{})});
  try{
   const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:name!=='firefox',hasTouch:true});
   let receive, resolve;
   const started=new Promise(r=>{receive=r;});
   const gate=new Promise(r=>{resolve=r;});
   await c.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',async route=>{
    const u=new URL(route.request().url());
    if(u.hostname!=='audit.invalid')return route.fulfill({status:204});
    const action=u.searchParams.get('action');
    if(action==='reviews'){
      receive();
      await gate;
      await route.fulfill({json:{ok:true,rating:5,count:12,url:'https://audit.invalid/',reviews:[{author:'Lab review',rating:5,text:'Lab fixture text. '.repeat(12)}]},headers:{'access-control-allow-origin':'*'}});
    }else{
      await route.fulfill({json:{ok:true,busy:[],prices:{}},headers:{'access-control-allow-origin':'*'}});
    }
   });
   const p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:'+port+'/#reviews');
   await started;
   await p.waitForFunction(()=>document.activeElement.id==='reviews');
   await p.evaluate(()=>{const t=document.querySelector('#booking').getBoundingClientRect().top+scrollY+150;scrollTo({top:t,behavior:'instant'});});
   await p.waitForFunction(()=>document.querySelector('#booking').getBoundingClientRect().top<-130);
   const measure=()=>p.evaluate(()=>({y:scrollY,top:document.querySelector('#booking').getBoundingClientRect().top,reviews:document.querySelector('#reviews').getBoundingClientRect().height}));
   const before=await measure();
   resolve();
   await p.locator('#reviews cite').filter({hasText:'Lab review'}).waitFor({state:'attached'});
   await p.waitForTimeout(180);
   const after=await measure();
   out[name]={before,after,errors};
   assert.ok(Math.abs(before.reviews-after.reviews)>40);
   assert.ok(Math.abs(before.top-after.top)<2);
   assert.deepEqual(errors,[]);
   console.log(label,name,JSON.stringify(out[name]));
  }finally{await b.close();fs.writeFileSync(path.join(__dirname,'reviews-'+label+'.json'),JSON.stringify(out,null,2));}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
