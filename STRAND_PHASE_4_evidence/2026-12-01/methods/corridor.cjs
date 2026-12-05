const fs = require('node:fs');
const { join } = require('node:path');
const { gzipSync } = require('node:zlib');
const assert = require('node:assert/strict');
const playwright = require(join(process.env.LOCALAPPDATA, 'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const [port = '4420', count = '5', mode = 'plain'] = process.argv.slice(2);
const origin = 'http://127.0.0.1:' + port;
const percentile = (values, p) => [...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1];
const traceCategories = 'devtools.timeline,blink.user_timing,cc,gpu,v8,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame';

async function saveTrace(cdp, name) {
  const done = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.end');
  const { stream } = await done;
  const chunks = [];
  for (;;) {
    const part = await cdp.send('IO.read', { handle: stream });
    chunks.push(Buffer.from(part.data, part.base64Encoded ? 'base64' : 'utf8'));
    if (part.eof) break;
  }
  await cdp.send('IO.close', { handle: stream });
  fs.writeFileSync(name, gzipSync(Buffer.concat(chunks), { level: 3 }));
}

async function main() {
  const browser = await playwright.chromium.launch({
    headless:true, channel:'chrome', args:['--disable-background-networking','--disable-background-timer-throttling'],
  });
  const runs = [];
  try {
    for (let i = 0; i < Number(count); i++) {
      const context = await browser.newContext({
        viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:2,
        locale:'uk-UA', timezoneId:'Europe/Kyiv'
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setBlockedURLs',{urls:['https://*', 'http://www.google.com/*']});
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:204800,uploadThroughput:93750});
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
      await cdp.send('Performance.enable');
      const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
      await page.addInitScript(() => {
        window.strandLoaf = [];
        if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
          new PerformanceObserver(list => {
            for (const f of list.getEntries()) window.strandLoaf.push({
              start:f.startTime, length:f.duration, blocking:f.blockingDuration,
              style:f.styleAndLayoutStart, js:f.scripts.map(s=>[s.sourceURL.split('/').at(-1),s.duration,s.forcedStyleAndLayoutDuration])
            });
          }).observe({type:'long-animation-frame',buffered:true});
        }
      });
      try {
        await page.goto(origin,{waitUntil:'domcontentloaded'});
        await page.locator('#works .sticky').waitFor({state:'attached'});
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => document.querySelector('.scissors-layer canvas')?.closest('.scissors-layer').style.opacity === '1', null, {timeout:25000});
        const geometry = await page.evaluate(() => {
          const sticky = document.querySelector('#works .sticky');
          return { start:sticky.parentElement.getBoundingClientRect().top+scrollY, distance:sticky.parentElement.offsetHeight-sticky.offsetHeight };
        });
        const trace = i === 0 && mode.includes('trace');
        if (trace) await cdp.send('Tracing.start', {transferMode:'ReturnAsStream',categories:traceCategories});
        const runsThisPage = [];
        const stage = mode.includes('decode') && (mode.startsWith('decode') || i % 4 === 1 || i % 4 === 2);
        await page.evaluate(({start}) => scrollTo({top:start-1.35*innerHeight,behavior:'instant'}), geometry);
        if (stage) {
          await page.evaluate(() => {
            const images = [...document.querySelectorAll('#works .sticky img')].slice(0,3);
            for (const image of images) {
              image.loading = 'eager';
              image.decode().catch(() => {});
            }
          });
        }
        await page.waitForTimeout(1000);
        for (let pass = 0; pass < 3; pass++) {
          const before = await metrics();
          const data = await page.evaluate(async ({geometry,pass}) => {
            const images = () => Array.from(document.querySelectorAll('#works .sticky img'), img => ({
              loaded:img.complete && img.naturalWidth>0,
              file:(img.currentSrc || img.src).split('/').at(-1)
            }));
            const start = performance.now();
            const startImages = images();
            performance.mark('corridor-pass-'+pass+'-start');
            const intervals=[];
            const duration = 1650;
            for (const [from,to,ms] of [[-.1,1,duration],[1,.72,200],[.72,0,450]]) {
              await new Promise(resolve => {
                let firstFrame, lastFrame;
                function step(now) {
                  firstFrame ??= now;
                  if (lastFrame !== undefined) intervals.push(now-lastFrame);
                  lastFrame = now;
                  const pct = Math.min((now-firstFrame)/ms,1);
                  scrollTo({top:geometry.start+(from+(to-from)*pct)*geometry.distance,behavior:'instant'});
                  if (pct === 1) resolve();
                  else requestAnimationFrame(step);
                }
                requestAnimationFrame(step);
              });
            }
            performance.mark('corridor-pass-'+pass+'-end');
            const end = performance.now();
            return {start,end,intervals,startImages,endImages:images()};
          },{geometry,pass});
          const after = await metrics();
          const loaf = await page.evaluate(({start,end})=>window.strandLoaf.filter(f=>f.start>=start&&f.start<end),data);
          const resources = await page.evaluate(() => performance.getEntriesByType('resource')
            .filter(e=>e.name.includes('/works/'))
            .map(e=>({file:e.name.split('/').at(-1),start:e.startTime,end:e.responseEnd,bytes:e.transferSize})));
          runsThisPage.push({
            ...data, p50:percentile(data.intervals,.5), p95:percentile(data.intervals,.95), p99:percentile(data.intervals,.99),
            over25:data.intervals.filter(ms=>ms>25).length, over50:data.intervals.filter(ms=>ms>50).length,
            layoutMs:(after.LayoutDuration-before.LayoutDuration)*1000,
            styleMs:(after.RecalcStyleDuration-before.RecalcStyleDuration)*1000,
            scriptMs:(after.ScriptDuration-before.ScriptDuration)*1000,
            heapDelta:after.JSHeapUsedSize-before.JSHeapUsedSize, loaf, resources
          });
          await page.waitForTimeout(250);
        }
        if (trace) await saveTrace(cdp,join(__dirname,'corridor-'+mode+'-trace.json.gz'));
        runs.push({stage,trace,geometry,passes:runsThisPage,errors});
        const result = {mode,browser:browser.version(),runs};
        fs.writeFileSync(join(__dirname,'corridor-'+mode+'.json'),JSON.stringify(result,null,2));
        console.log(mode, i+1, runsThisPage.map(p=>p.p95.toFixed(1)).join(' / '), 'images',
          runsThisPage[0].startImages.filter(p=>p.loaded).length, '→',runsThisPage[0].endImages.filter(p=>p.loaded).length);
        assert.deepEqual(errors,[]);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode=1; });
