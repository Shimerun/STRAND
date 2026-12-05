const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const pw = require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const [port='4420', engine='chromium', id='before'] = process.argv.slice(2);
const root = join(__dirname,'responsive',id,engine);
fs.mkdirSync(root,{recursive:true});
const base = 'http://127.0.0.1:'+port+'/';
const points = [320,321,359,360,361,389,390,391,439,440,441,479,480,481,567,568,569,
  599,600,601,639,640,641,767,768,769,899,900,901,1023,1024,1025,1120,1279,1280,1281,1440];
const widths = engine === 'chromium' ? [...new Set([...points, ...Array.from({length:141},(_,i)=>320+8*i)])].sort((a,b)=>a-b) : points;
const short = [[568,320],[667,375],[740,360],[844,390],[932,430],[1000,499],[1000,500],[1000,501],[1023,480],[1024,480]];
const screens = new Set(['320x568','568x320','639x844','640x844','767x900','768x900','1000x500','1000x501','1023x768','1024x768','1280x900','1440x900']);
const sizes = [...widths.map(w=>[w,w<360?568:w<768?844:w<1024?900:w<1280?768:900]),...short];
const asSize = ([width,height])=>({width,height});

async function main() {
  const browser = await pw[engine].launch({headless:true,...(engine==='chromium'?{channel:'chrome'}:{})});
  const results = [], errors = [];
  try {
    const context = await browser.newContext({
      viewport:asSize(sizes[0]), hasTouch:true, isMobile:engine!=='firefox', deviceScaleFactor:1,
      locale:'uk-UA', timezoneId:'Europe/Kyiv'
    });
    await context.route(u=>u.protocol==='https:',r=>r.fulfill({status:204}));
    const page = await context.newPage();
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.locator('#contacts').waitFor({state:'attached'});
    await page.evaluate(()=>document.fonts.ready);
    for(const size of sizes) {
      const [w,h]=size;
      const key = size.join('x');
      await page.setViewportSize(asSize(size));
      await page.evaluate(async () => {
        scrollTo({top:0,behavior:'instant'});
        for(let i=0;i<3;i++) await new Promise(requestAnimationFrame);
      });
      const row = await page.evaluate((key) => {
        const header = document.querySelector('header');
        const h1 = document.querySelector('h1');
        const hero = h1.closest('[data-hero-content]');
        const bar = document.querySelector('.safe-area-x.fixed.bottom-0');
        const rect = e=>e.getBoundingClientRect();
        const before = e=>Math.round(-rect(e).left);
        const after = e=>Math.round(rect(e).right-innerWidth);
        const visible = e=>getComputedStyle(e).visibility!=='hidden' && Boolean(e.getClientRects().length);
        const exact = e=>{const box=rect(e); return [box.left,box.top,box.width,box.height].map(v=>Math.round(v*10)/10);};
        const textRects = e=>{
          const tree = document.createTreeWalker(e,NodeFilter.SHOW_TEXT,{acceptNode(node){
            return node.textContent.trim() && !node.parentElement.closest('.sr-only,[aria-hidden]') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          }});
          const lines=[];
          while (tree.nextNode()) {
            const r = document.createRange();
            r.selectNodeContents(tree.currentNode);
            lines.push(...Array.from(r.getClientRects()));
          }
          return lines;
        };
        const nav = Array.from(header.querySelectorAll('a,button')).filter(e=>visible(e) && !e.classList.contains('sr-only'));
        const ctas = Array.from(hero.querySelectorAll('[data-hero-action]')).filter(visible);
        const heroBox=rect(hero);
        const headerBox=rect(header);
        const issues=[];
        if(document.documentElement.scrollWidth>document.documentElement.clientWidth+1)issues.push('root-viewport');
        if(document.body.scrollWidth>innerWidth+1) issues.push('body-overflow');
        if(document.querySelectorAll('h1').length!==1)issues.push('heading-count');
        if(!ctas.some(e=>e.dataset.heroAction==='book'))issues.push('primary-hidden');
        for (const e of [...ctas,h1]) {
          const label=e.dataset.heroAction || e.tagName.toLowerCase();
          const b=rect(e);
          if (before(e)>1 || after(e)>1) issues.push(label+'-offside');
          const lines = textRects(e);
          if (lines.some(r=>r.right>b.right+1 || r.left<b.left-1)) issues.push(label+'-text-overflow');
          if (b.bottom>heroBox.bottom+1) issues.push(label+'-clipped-by-frame');
          if (b.top<headerBox.bottom-1) issues.push(label+'-behind-header');
        }
        for (const [i,a] of nav.entries()) {
          const r=rect(a);
          if(before(a)>1 || after(a)>1)issues.push('header-offside-'+i);
          for(const b of nav.slice(i+1)){
            const s=rect(b);
            if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1 && Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)issues.push('header-overlap-'+i);
          }
        }
        const pin = document.querySelector('#works .sticky');
        return {
          key, issues, width:[innerWidth,document.documentElement.clientWidth,document.body.scrollWidth],
          nav:nav.map(e=>({name:e.getAttribute('aria-label')||e.textContent.trim().slice(0,45),box:exact(e)})),
          hero:{ box:exact(hero), h1:exact(h1), size:parseFloat(getComputedStyle(h1).fontSize), lines:textRects(h1).length,
            ctas:ctas.map(e=>({label:e.dataset.heroAction,box:exact(e)})), pin:document.querySelector('#top').offsetHeight-hero.offsetHeight},
          corridor:{height:pin.offsetHeight, distance:pin.parentElement.offsetHeight-pin.offsetHeight},
          mobileBar:!!bar && getComputedStyle(bar).display!=='none'
        };
      },key);
      results.push(row);
      if (screens.has(key) || row.issues.length && results.filter(x=>x.issues.length).length <= 4) {
        await page.screenshot({path:join(root,key+'.jpg'),type:'jpeg',quality:84,scale:'css'});
      }
    }
    fs.writeFileSync(join(root,'geometry.json'),JSON.stringify({browser:browser.version(),results,errors},null,2));
    console.log(id,engine,results.length,'samples',JSON.stringify(results.filter(r=>r.issues.length).map(({key,issues})=>[key,issues])));
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});