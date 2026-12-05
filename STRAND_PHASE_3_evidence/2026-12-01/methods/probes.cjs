const assert=require('node:assert/strict');
const { writeFileSync,mkdirSync }=require('node:fs');
const { join }=require('node:path');
const { chromium }=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const choices={a:4422,b:4426,c:4427,d:4428,e:4429,f:4430,final:4423,before:4420};
const names=process.argv.slice(2);
const out=join(__dirname,'probes');
mkdirSync(out,{recursive:true});
async function main(){
 const b=await chromium.launch({headless:true,channel:'chrome'});
 try{
  for(const name of names){
   const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'uk-UA',timezoneId:'Europe/Kyiv'});
   await c.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',r=>r.fulfill(r.request().isNavigationRequest()?{contentType:'text/html',body:'<title>Mock external destination</title>'}:{status:204}));
   await c.addInitScript(()=>{
    const original=window.matchMedia.bind(window);
    let created=0, listen=0;
    window.matchMedia=q=>{
     created++;
     const media=original(q),add=media.addEventListener.bind(media);
     media.addEventListener=(type,...args)=>{if(type==='change')listen++;return add(type,...args);};
     return media;
    };
    window.phase3Media=()=>[created,listen];
   });
   const p=await c.newPage(),errors=[],req=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(/^Warning:.*(hydr|match)|ResizeObserver loop/.test(m.text())) errors.push(m.text());});
   p.on('request',r=>req.push(new URL(r.url()).pathname));
   const base='http://127.0.0.1:'+choices[name]+'/';
   await p.goto(base);
   await p.locator('#contacts').waitFor({state:'attached'});
   await p.waitForTimeout(650);
   const data={name,errors,initial:await p.evaluate(()=>({media:phase3Media(),h1:document.querySelectorAll('h1').length,bodyNodes:document.querySelectorAll('body *').length,detailsLinks:document.querySelectorAll('#services details a').length})),requests:req};
   const summary=p.locator('#services summary').first();
   await summary.scrollIntoViewIfNeeded();
   await summary.focus();
   await p.keyboard.press('Enter');
   const links=p.locator('#services details[open] a');
   await links.first().waitFor({state:'visible'});
   const popupPending=p.waitForEvent('popup',{timeout:8000});
   await links.first().click();
   const popup=await popupPending;await popup.waitForLoadState();await popup.close();
   data.service={count:await links.count(),serviceHref:await links.first().getAttribute('href')};
   await summary.focus();
   await p.keyboard.press('Enter');
   assert.equal(await p.locator('#services details[open]').count(),0);
   const toggle=p.locator('header button[aria-controls="#mobile-menu"],header button[aria-controls="mobile-menu"]').first();
   await toggle.tap();
   const about=p.locator('#mobile-menu a[href="#about"]');
   await about.tap();
   await p.waitForFunction(()=>document.activeElement.id==='about');
   data.anchor=await p.evaluate(()=>({hash:location.hash,focus:document.activeElement.id,rest:document.querySelector('[data-rest-top]')?.dataset.restTop,y:scrollY}));
   if(name==='d'){
    await c.route('**/assets/BarberProfile-*.js',async r=>{await new Promise(resolve=>setTimeout(resolve,1300));await r.continue();});
    const trigger=p.locator('#team button[aria-haspopup=dialog]').first();
    await trigger.scrollIntoViewIfNeeded();
    const start=Date.now();
    await trigger.tap();
    data.dialogDuringDelay=await p.locator('[role=dialog]').count();
    await p.locator('[role=dialog]').waitFor();
    data.firstDialogDelayMs=Date.now()-start;
    await p.keyboard.press('Escape');
   }
   if(name==='b'||name==='final'){
    const before=await p.locator('#top h1').elementHandle();
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.locator('[data-hero-underlay]').waitFor({state:'detached'});
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.locator('[data-rest-top]').waitFor({state:'attached'});
    const same=await p.evaluate(node=>node===document.querySelector('#top h1'),before);
    assert.equal(same,true);
    data.reducedRoundTrip=same;
   }
   if(name==='f'){
    await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await p.waitForFunction(()=>[...document.querySelectorAll('.scissors-layer')].some(e=>e.querySelector('canvas')&&getComputedStyle(e).visibility==='visible'&&Number(e.style.opacity)>.8),null,{timeout:10000});
    data.canvas=await p.evaluate(()=>{const node=document.querySelector('.scissors-layer canvas');return [node.width,node.height];});
    await p.screenshot({path:join(out,'f-chrome-hero.jpg'),quality:75,type:'jpeg',scale:'css'});
   }
   writeFileSync(join(out,name+'.json'),JSON.stringify(data,null,2));
   console.log(name,JSON.stringify({...data,requests:req.length}));
   assert.deepEqual(errors,[]);
   await c.close();
  }
 }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});