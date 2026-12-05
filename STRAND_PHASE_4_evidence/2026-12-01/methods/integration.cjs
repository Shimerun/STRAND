const assert=require('node:assert/strict');
const {writeFileSync}=require('node:fs');
const {join}=require('node:path');
const {chromium}=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const origin='http://127.0.0.1:4424/';
const shop='https://shimerun.github.io/STRAND/';

async function main(){
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  const final={};
  try {
    for(const fail of [false,true]) {
      const context=await browser.newContext({
        viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'uk-UA'
      });
      const calls=[],errors=[];
      let allow;
      const wait=new Promise(resolve=>{allow=resolve});
      try {
        await context.addInitScript(()=>localStorage.setItem('strand:prices',JSON.stringify({haircut:{'oleh-dok':781,'liubov-zainchkovska':640}})));
        await context.route('https://**/*',async route=>{
          const req=route.request(), url=new URL(req.url());
          if (url.hostname!=='audit.invalid') return route.abort('failed');
          assert.equal(req.method(),'GET');
          const action=url.searchParams.get('action');
          calls.push(action);
          if (action==='prices') await wait;
          const json=action==='prices'?{ok:!fail,prices:{haircut:{'oleh-dok':782,'liubov-zainchkovska':640}}}:
            action==='reviews'?{ok:!fail,rating:4.9,count:12,reviews:[{author:'Лабораторний відгук',text:'Працює тестова відповідь.',rating:5}]}:{ok:true,busy:[]};
          await route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
        });
        const page=await context.newPage();
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(origin+'#services');
        await page.waitForFunction(()=>document.activeElement.id==='services');
        const service=page.locator('#services details').first();
        await service.locator('summary').press('Enter');
        const barber=service.getByRole('button',{name:/Олег Док/u});
        await barber.waitFor();
        const cache=await barber.textContent();
        assert.match(cache,/781/u);
        const priceReply = page.waitForEvent('response',r=>r.url().includes('action=prices'));
        allow();
        if(!fail) await barber.getByText(/782/u).waitFor();
        else await priceReply;
        const fresh=await barber.textContent();
        assert.match(fresh,fail?/781/u:/782/u);
        await page.locator('#reviews').scrollIntoViewIfNeeded();
        await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('action=reviews')));
        if(!fail) await page.getByText('Лабораторний відгук',{exact:true}).waitFor({state:'attached'});
        const reviews = await page.locator('#reviews cite').allTextContents();
        assert.equal(reviews.some(r=>r.includes('Лабораторний відгук')),!fail);
        await page.locator('#contacts').scrollIntoViewIfNeeded();
        const contacts = await page.locator('#contacts a').evaluateAll(nodes=>nodes.map(e=>e.href));
        assert.ok(contacts.some(u=>u.startsWith('https://www.google.com/maps/dir')));
        assert.ok(contacts.some(u=>u.startsWith('tel:')));
        assert.deepEqual(errors,[]);
        final[fail?'failure':'success']={cache,fresh,reviews,contacts,calls,errors};
      } finally { allow(); await context.close(); }
    }

    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors=[],blockedHosts=[];
    await context.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.hostname==='shimerun.github.io') return route.continue();
      blockedHosts.push(u.hostname);
      return route.abort('blockedbyclient');
    });
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    const response=await page.goto(shop,{waitUntil:'domcontentloaded',timeout:18000});
    await page.locator('#booking').waitFor({state:'attached',timeout:10000});
    final.published={
      status:response.status(), bookingForm:await page.locator('#booking form').count(),
      actionDestinations:await page.locator('#booking a').evaluateAll(nodes=>nodes.map(e=>{
        const u=new URL(e.href);
        return u.protocol==='tel:'?'tel:':u.origin+u.pathname;
      })), errors,blockedHosts:[...new Set(blockedHosts)]
    };
    await context.close();
  } finally {
    writeFileSync(join(__dirname,'integration.json'),JSON.stringify(final,null,2));
    await browser.close();
  }
  console.log(JSON.stringify({prices:[final.success.cache,final.success.fresh,final.failure.fresh],calls:final.success.calls,public:final.published}));
}
main().catch(error=>{console.error(error);process.exitCode=1;});