const assert=require('node:assert/strict');
const {writeFileSync,mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {chromium,webkit,firefox}=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const [port='4420',label='before',engine='chrome',width='390',height='844',form='no']=process.argv.slice(2);
const url='http://127.0.0.1:'+port+'/';
async function main(){
 const browser=await ({chrome:chromium,webkit,firefox}[engine]).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});
 try {
  const c=await browser.newContext({viewport:{width:+width,height:+height},deviceScaleFactor:2,hasTouch:+width<1024,isMobile:+width<1024&&engine!=='firefox',locale:'uk-UA',timezoneId:'Europe/Kyiv'});
  await c.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',r=>r.fulfill({contentType:'text/html',body:'<title>Lab fixture</title>'}));
  const p=await c.newPage(),errors=[],consoleErrors=[];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
  let release;
  const gate=new Promise(resolve=>{release=resolve;});
  await c.route('**/assets/index-*.js',async r=>{await gate;await r.continue();});
  await p.goto(url,{waitUntil:'commit'});
  const top=p.locator('#top h1');
  await top.waitFor();
  const first=p.locator('[data-hero-action=book]').first();
  await first.focus();
  await p.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1200))]));
  const before=await p.evaluate(()=>{
    const h=document.querySelector('#top h1'), action=document.querySelector('[data-hero-action=book]');
    window.preserved={h,action};
    const r=h.getBoundingClientRect();
    return {heading:[r.x,r.y,r.width,r.height],href:action.getAttribute('href'),focus:document.activeElement===action};
  });
  if(form==='form')await first.tap();
  release();
  await p.locator('#contacts').waitFor({state:'attached'});
  await p.waitForTimeout(300);
  const after=await p.evaluate(()=>{
    const h=document.querySelector('#top h1'),action=document.querySelector('[data-hero-action=book]');
    const r=h.getBoundingClientRect();
    return {heading:[r.x,r.y,r.width,r.height],sameHeading:h===window.preserved.h,sameAction:action===window.preserved.action,focus:document.activeElement===action,activeId:document.activeElement.id,count:document.querySelectorAll('h1').length,hash:location.hash};
  });
  const out={label,engine,before,after,errors,consoleErrors};
  mkdirSync(join(__dirname,'identity'),{recursive:true});
  writeFileSync(join(__dirname,'identity',label+'-'+engine+'-'+width+'x'+height+(form==='form'?'-form':'')+'.json'),JSON.stringify(out,null,2));
  console.log(JSON.stringify(out));
  assert.equal(after.count,1);
  assert.deepEqual(errors,[]);
  if(label!=='before'){
    assert.equal(after.sameHeading,true);
    assert.equal(after.sameAction,true);
    if(form==='form')assert.equal(after.activeId,'booking');
    else assert.equal(after.focus,true);
  }
 } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});