const assert = require('node:assert/strict');
const {mkdirSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
const pw = require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));

const [label='before', engine='chrome'] = process.argv.slice(2);
const formUrl = 'http://127.0.0.1:'+(label==='before'?4421:4424)+'/';
const easyUrl = 'http://127.0.0.1:'+(label==='before'?4420:4423)+'/';
const dir = join(__dirname,'startup',label,engine);
mkdirSync(dir,{recursive:true});
const results={};
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';

async function main() {
  const browser = await ({chrome:pw.chromium, webkit:pw.webkit, firefox:pw.firefox})[engine].launch({
    headless:true,...(engine==='chrome'?{channel:'chrome'}:{})
  });
  try {
    for (const mode of ['failed-form','disabled-form','failed-external','delayed-form','delayed-services','delayed-media']) {
      const context = await browser.newContext({
        viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:engine!=='firefox',
        hasTouch:true, locale:'uk-UA', timezoneId:'Europe/Kyiv', javaScriptEnabled:mode!=='disabled-form',
      });
      const fixtureUrl = mode==='failed-external'?easyUrl:formUrl;
      const failed = mode.startsWith('failed') || mode==='disabled-form';
      const errors=[], external=[];
      let release, releaseMedia;
      const gate = new Promise(resolve=>{release=resolve});
      const mediaGate = new Promise(resolve=>{releaseMedia=resolve});
      try {
        await context.route('https://**/*',r=>{
          const u=new URL(r.request().url());
          external.push(u.hostname);
          if (u.hostname==='audit.invalid') {
            const body = u.searchParams.get('action')==='prices'?{ok:true,prices:{haircut:{'oleh-dok':789}}}:{ok:true,busy:[]};
            return r.fulfill({json:body,headers:{'access-control-allow-origin':'*'}});
          }
          return r.fulfill({contentType:'text/html',body:'<title>Read-only lab</title>'});
        });
        if(mode!=='disabled-form')await context.route('**/assets/index-*.js',async r=>{
          if(failed) return r.abort('failed');
          await gate;
          await r.continue();
        });
        if(mode==='delayed-media') await context.route(/montserrat-.*woff2|\/images\/hero\.webp/,async r=>{
          await mediaGate;
          await r.continue();
        });
        const page = await context.newPage();
        page.on('pageerror',error=>errors.push(error.message));
        page.setDefaultTimeout(8000);
        await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'));
        await page.goto(fixtureUrl,{waitUntil:'commit'});
        const h = page.locator('#top h1');
        const action = page.locator('[data-hero-action=book]').first();
        await h.waitFor();
        await action.focus();
        const before = await page.evaluate(()=>{
          const heading = document.querySelector('#top h1');
          const button = document.querySelector('[data-hero-action=book]');
          window.initial = {heading,button};
          return {single:document.querySelectorAll('h1').length,focus:document.activeElement===button,
            href:button.getAttribute('href'),status:document.querySelector('[data-hero-band=top] span')?.textContent,
            fonts:document.fonts.status,photo:document.querySelector('#top img').complete};
        });
        if (mode==='failed-external') {
          const popupReady = page.waitForEvent('popup');
          await action.press('Enter');
          const popup = await popupReady;
          await popup.waitForLoadState('domcontentloaded');
          results[mode]={before,host:new URL(popup.url()).hostname,external,errors};
          assert.match(popup.url(),/^https:\/\/booking\.easyweek\.com\.ua\/strand/);
        } else if (failed) {
          await action.press('Enter');
          const result = await page.evaluate(()=>{
            const target=document.querySelector(location.hash);
            const tel=target?.querySelector('a[href^="tel:"]');
            return {hash:location.hash,y:scrollY,target:!!target,visible:!!tel?.getClientRects().length,
              phone:tel?.getAttribute('href'),single:document.querySelectorAll('h1').length};
          });
          await page.screenshot({path:join(dir,mode+'.jpg'),type:'jpeg',quality:82,scale:'css'});
          results[mode]={before,...result,errors};
        } else {
          if(mode==='delayed-form')await action.press('Enter');
          if(mode==='delayed-services')await page.locator('[data-hero-action=services]').first().press('Enter');
          if(mode==='delayed-media') {
            await page.screenshot({path:join(dir,mode+'.jpg'),type:'jpeg',quality:82,scale:'css',timeout:5000});
            releaseMedia();
          }
          release();
          await page.locator('#contacts').waitFor({state:'attached'});
          const id = mode==='delayed-form'?'booking':mode==='delayed-services'?'services':null;
          if(id) await page.waitForFunction(id=>document.activeElement.id===id,id);
          const after=await page.evaluate(()=>{
            const heading = document.querySelector('#top h1');
            const button = document.querySelector('[data-hero-action=book]');
            return {sameH1:heading===window.initial.heading,sameCTA:button===window.initial.button,
              single:document.querySelectorAll('h1').length,activeId:document.activeElement.id,
              ctaFocus:document.activeElement===button,hash:location.hash,
              status:document.querySelector('[data-hero-band=top] span')?.textContent,
              bookingTargets:document.querySelectorAll('#booking').length};
          });
          results[mode]={before,after,errors};
          assert.deepEqual([after.sameH1,after.sameCTA,after.single,after.bookingTargets],[true,true,1,1]);
          assert.match(after.status,/відчинено.*21:00/iu);
          if(id) assert.equal(after.hash,'#'+id);
          else assert.ok(after.ctaFocus);
        }
        assert.deepEqual(errors,[]);
      } catch (error) {
        results[mode]={...results[mode],error:error.message,errors};
      } finally {
        release();
        releaseMedia();
        await context.close();
      }
    }
  } finally {
    writeFileSync(join(dir,'results.json'),JSON.stringify({browser:browser.version(),results},null,2));
    await browser.close();
  }
  for(const [mode,data] of Object.entries(results)) assert.ok(!data.error,mode+': '+data.error);
  for(const mode of ['failed-form','disabled-form']) {
    assert.equal(results[mode].hash,'#booking',mode);
    assert.equal(results[mode].visible,true,mode+': booking target needs a visible telephone alternative');
    assert.equal(results[mode].single,1,mode);
  }
}
main().catch(err=>{console.error(err);process.exitCode=1;});