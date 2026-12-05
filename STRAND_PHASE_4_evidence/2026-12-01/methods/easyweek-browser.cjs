const { chromium } = require(require('node:path').join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const {writeFileSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
(async()=>{
  const links=JSON.parse(readFileSync(join(__dirname,'external.json'),'utf8')).pages;
  const b=await chromium.launch({channel:'chrome',headless:true});
  const outcomes=[];
  try {
    for(const sample of [links[0],links[1],links.at(-1)]) {
      const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'uk-UA'});
      const blockedMethods=[];
      try {
        await c.route('**/*',r=>{
          if (['GET','HEAD','OPTIONS'].includes(r.request().method())) return r.continue();
          blockedMethods.push(r.request().method());
          return r.abort('blockedbyclient');
        });
        const p=await c.newPage();
        const response=await p.goto(sample.url,{waitUntil:'domcontentloaded',timeout:16000});
        await p.waitForFunction(()=>document.body.innerText.trim().length>12,null,{timeout:6500}).catch(()=>{});
        const body = await p.locator('body').innerText();
        const outcome = {
          kind:sample.kind,status:response.status(),title:await p.title(),documentHost:new URL(p.url()).host,
          shopName:/strand/i.test(body),
          expectedBarber:/олег док|oleh dok/iu.test(body),
          controls:(await p.locator('button,a').count()),
          bodyLength:body.trim().length, blockedMethods:[...new Set(blockedMethods)]
        };
        outcomes.push(outcome);
        console.log(JSON.stringify(outcome));
      } catch(error){ outcomes.push({kind:sample.kind,error:error.message}); }
      finally{await c.close();}
    }
  } finally {
    writeFileSync(join(__dirname,'easyweek-browser.json'),JSON.stringify(outcomes,null,2));
    await b.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});