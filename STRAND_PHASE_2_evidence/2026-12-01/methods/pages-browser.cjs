const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(path.join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const origin='http://127.0.0.1:4415';
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  const p=await c.newPage(), errors=[],local=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.url().startsWith(origin))local.push([new URL(r.url()).pathname,r.status()]);});
  await c.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin)return r.fulfill({status:204});
   if(!u.pathname.startsWith('/STRAND/'))return r.abort();
   const proxy=new URL(u.pathname.slice('/STRAND'.length)+u.search,origin).href;
   return r.fulfill({response:await r.fetch({url:proxy})});
  });
  await p.goto(origin+'/STRAND/#about');
  await p.waitForFunction(()=>document.activeElement.id==='about');
  const heading=await p.locator('#top h1').count();
  const about=await p.locator('#about h2').textContent();
  await p.evaluate(()=>Promise.all([fetch('/STRAND/robots.txt'),fetch('/STRAND/sitemap.xml')]));
  assert.equal(heading,1);
  assert.ok(local.length>=6);
  assert.deepEqual(errors,[]);
  assert.ok(local.every(([path,status])=>path.startsWith('/STRAND/')&&status<400));
  assert.ok(local.some(([path])=>path.endsWith('.woff2')));
  assert.ok(local.some(([path])=>path.endsWith('/hero.webp')));
  fs.writeFileSync(path.join(__dirname,'pages-browser.json'),JSON.stringify({heading,about,local,errors},null,2));
  console.log('Pages prefix',local.length,'HTTP responses',heading,'H1',errors.length,'errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});