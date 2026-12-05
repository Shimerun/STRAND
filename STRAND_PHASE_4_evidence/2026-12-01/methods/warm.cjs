const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {chromium} = require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const phases = {phase2:4422,phase3:4420,phase4:4423};
const orders = [
  ['phase2','phase3','phase4'], ['phase4','phase3','phase2'],
  ['phase3','phase4','phase2'], ['phase2','phase4','phase3']
];
const runs=[];
const file=join(__dirname,'warm-cache.json');
const settleMs=4200;

async function run(browser, phase, pair) {
  const context = await browser.newContext({
    viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,locale:'uk-UA',timezoneId:'Europe/Kyiv'
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page), errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  try {
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs',{urls:['*google.com/maps*','*audit.invalid*']});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:204800,uploadThroughput:93750,connectionType:'cellular3g'});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await page.addInitScript(()=>{
      const state = window.paintAudit = {lcp:[],tasks:[],cls:[]};
      new PerformanceObserver(list=>{
        for (const entry of list.getEntries()) {
          const el = entry.element;
          const r = el?.getBoundingClientRect();
          const x = r ? Math.max(0, Math.min(innerWidth-1, (Math.max(r.left,0)+Math.min(innerWidth,r.right))/2)) : 0;
          const y = r ? Math.max(0, Math.min(innerHeight-1, (Math.max(r.top,0)+Math.min(innerHeight,r.bottom))/2)) : 0;
          const hit = document.elementFromPoint(x,y);
          state.lcp.push({
            time:entry.startTime, size:entry.size, tag:el?.tagName, file:entry.url.split('/').at(-1),
            intersection:r ? [Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left)),Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))] : null,
            section:el?.closest('section[id]')?.id, hitSection:hit?.closest('section[id]')?.id
          });
        }
      }).observe({type:'largest-contentful-paint',buffered:true});
      new PerformanceObserver(list=>state.tasks.push(...list.getEntries().map(e=>[e.startTime,e.duration]))).observe({type:'longtask',buffered:true});
      new PerformanceObserver(list=>state.cls.push(...list.getEntries().filter(e=>!e.hadRecentInput).map(e=>e.value))).observe({type:'layout-shift',buffered:true});
    });
    const nav = async kind => {
      const start=Date.now();
      await page.goto('http://127.0.0.1:'+phases[phase]+'/',{waitUntil:'domcontentloaded'});
      await page.locator('#contacts').waitFor({state:'attached'});
      await page.waitForTimeout(Math.max(0,settleMs-(Date.now()-start)));
      return page.evaluate(() => {
        const paints=performance.getEntriesByType('paint');
        const top=document.querySelector('#top h1');
        const box=top.getBoundingClientRect();
        const resources=performance.getEntriesByType('resource').filter(e=>/index-|about\.webp|hero\.webp|woff2/.test(e.name))
          .map(e=>({url:new URL(e.name).pathname,start:e.startTime,end:e.responseEnd,transfer:e.transferSize,body:e.encodedBodySize}));
        return {...window.paintAudit,fcp:paints.find(e=>e.name==='first-contentful-paint')?.startTime,y:scrollY,
          top:[box.x,box.y,box.width,box.height],resources};
      });
    };
    const cold=await nav('cold'), warm=await nav('warm');
    assert.ok(warm.resources.some(r=>r.url.includes('index-') && r.transfer===0 && r.body>0),phase+' needs a warm-cache hit');
    assert.equal(warm.y,0);
    assert.ok(cold.lcp.length && warm.lcp.length);
    assert.deepEqual(errors,[]);
    return {phase,pair,cold,warm,errors};
  } finally { await context.close(); }
}

async function main() {
  const browser = await chromium.launch({headless:true,channel:'chrome',args:['--disable-background-networking','--disable-background-timer-throttling']});
  try {
    for (const [i,order] of orders.entries()) {
      for (const phase of order) {
        const row=await run(browser,phase,i+1);
        runs.push(row);
        fs.writeFileSync(file,JSON.stringify({browser:browser.version(),settleMs,orders,runs},null,2));
        console.log(phase,i+1,'cold',row.cold.lcp.at(-1).time,'warm',row.warm.fcp,row.warm.lcp.map(e=>[e.time,e.tag,e.file,e.hitSection]));
      }
    }
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});