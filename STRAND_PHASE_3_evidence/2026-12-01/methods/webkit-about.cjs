const {webkit,devices}=require(require('node:path').join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const fs=require('node:fs');
const [port='4423',label='before-fix',count='4']=process.argv.slice(2);
const url='http://127.0.0.1:'+port+'/';
const report=[];
(async()=>{
 const b=await webkit.launch({headless:true});
 try{
  for(let n=0;n<+count;n++){
   const c=await b.newContext({...devices['iPhone 14'],viewport:{width:390,height:844},deviceScaleFactor:2,locale:'uk-UA',timezoneId:'Europe/Kyiv'});
   await c.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',r=>r.fulfill({status:204}));
   await c.addInitScript(()=>{
    window.qaHistory=[];
    const line=(name,arg)=>qaHistory.push([Math.round(performance.now()),name,scrollY,arg]);
    const scroll=window.scrollTo;
    window.scrollTo=function(...args){line('scrollTo',args);return Reflect.apply(scroll,this,args);};
    const focus=HTMLElement.prototype.focus;
    HTMLElement.prototype.focus=function(...args){if(this.id)line('focus',this.id);return Reflect.apply(focus,this,args);};
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,v){if(key==='strand:place')line('save',JSON.parse(v));return Reflect.apply(write,this,[key,v]);};
    for(const name of ['scroll','pageshow','pagehide'])window.addEventListener(name,e=>line(name,e.persisted??null));
    window.document.fonts.ready.then(()=>line('first fonts ready'));
   });
   const p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'#about');
   await p.waitForFunction(()=>document.activeElement.id==='about',undefined,{timeout:10000});
   const inspect=()=>p.evaluate(()=>{
    const d=s=>document.querySelector(s),h=d('#about h2'),stage=d('[data-hero-frame]'),now=performance.now();
    const styles=(selector)=>{const e=d(selector);if(!e)return null;const s=getComputedStyle(e);return [s.opacity,s.visibility,s.transform,e.getBoundingClientRect().top];};
    return {now:Math.round(now),y:scrollY,ready:document.fonts.status,active:document.activeElement.id,rest:d('[data-rest-top]')?.dataset.restTop,hero:styles('[data-hero-frame]'),about:styles('#about'),words:[...h.querySelectorAll('[aria-hidden=true] > span > span')].map(e=>getComputedStyle(e).transform),text:styles('[data-portal=text]'),photo:styles('[data-portal=photo]'),cssPin:d('#top').offsetHeight-stage.offsetHeight,history:window.qaHistory};
   });
   const shots=[];
   for(const delay of [0,45,220,820]){
    if(delay)await p.waitForTimeout(delay);
    shots.push(await inspect());
   }
   await p.evaluate(()=>scrollTo({top:scrollY+2,behavior:'instant'}));
   await p.waitForTimeout(250);
   shots.push(await inspect());
   await p.evaluate(()=>{const el=document.querySelector('#reviews');history.replaceState(null,'','#reviews'); scrollTo({top:scrollY+el.getBoundingClientRect().top+48,behavior:'instant'});});
   await p.waitForTimeout(500);
   const pre=await inspect();
   await p.reload();
   await p.locator('#contacts').waitFor({state:'attached'});
   await p.waitForTimeout(1250);
   const post=await inspect();
   const rec={browser:b.version(),port,run:n+1,shots,pre,post,errors};
   report.push(rec);
   console.log(label,n+1,JSON.stringify({shots:shots.map(({now,y,rest,words,hero,text})=>({now,y,rest,words,hero,text})),pre:[pre.y,pre.history.slice(-4)],post:[post.y,post.history.slice(-8)],errors}).slice(0,4900));
   await c.close();
  }
 } finally{await b.close();fs.writeFileSync(require('node:path').join(__dirname,'webkit-'+label+'.json'),JSON.stringify(report,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1});