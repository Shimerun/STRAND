const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');
const { chromium, webkit, firefox, devices } = require(join(process.env.LOCALAPPDATA, 'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const [phase = 'after', engine = 'chrome', scope = 'mobile'] = process.argv.slice(2);
const url = 'http://127.0.0.1:' + {before:4420, trial:4422, after:4423}[phase] + '/';
const desktop = scope === 'desktop';
const mobileSizes = [[320,568],[360,800],[375,812],[390,844],[393,852],[412,915],[430,932],[440,956],[568,320],[768,1024],[1024,768]];
const desktopSizes = [[1280,720],[1440,900],[1920,1080],[2560,1440]];
const motionSizes = [[320,568],[390,844],[568,320],[768,1024]];
const sizes = desktop ? desktopSizes : scope === 'mobile' ? mobileSizes : motionSizes;
const out = join(__dirname, 'visual', phase, engine, scope);
const sections = ['top','about','services','team','works','reviews','booking','contacts','footer'];
const runs = [];
const ensure = dir => fs.mkdirSync(dir, { recursive:true });
const save = () => fs.writeFileSync(join(out, 'index.json'), JSON.stringify(runs, null, 2));
ensure(out);
const round = n => Math.round(n * 10) / 10;
const pct = n => String(n).padStart(3,'0');

async function jump(p,y, settle) {
  await p.evaluate(value => scrollTo({top:value,behavior:'instant'}), y);
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  if (settle) await p.waitForTimeout(settle);
}

async function measure(p) {
  return p.evaluate(() => {
    const box = el => el ? [...['x','y','width','height'].map(k=>Math.round(el.getBoundingClientRect()[k]))] : null;
    const visible = el => {
      const s = getComputedStyle(el), r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && s.visibility === 'visible' && !el.closest('[inert],[aria-hidden=true]');
    };
    const usable = el => {
      if (!visible(el)) return false;
      const r = el.getBoundingClientRect();
      return r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 &&
        el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
    };
    const track = document.querySelector('footer').firstElementChild;
    const closing = track.querySelector('[data-own-cta]')?.closest('a,button') ?? track.querySelector('a,button');
    const closingWrap = track.querySelector('.sticky > div > div:nth-child(2)');
    const positions = [...document.querySelectorAll('main section[id],footer')].map(el=>[el.id||'footer',box(el),el.scrollWidth-el.clientWidth]);
    const headings = [...document.querySelectorAll('main :is(h1,h2,h3,summary),footer h2')].filter(visible);
    return {
      y:Math.round(scrollY), viewport:[innerWidth,innerHeight],
      document:[document.documentElement.clientWidth,document.documentElement.scrollWidth,document.body.scrollWidth],
      h1:document.querySelectorAll('h1').length,
      clipped:headings.filter(el=>el.scrollWidth > el.clientWidth+2).map(el=>[el.closest('section')?.id,el.textContent.trim().slice(0,56),el.scrollWidth-el.clientWidth,box(el)]),
      positions, activatableBooking:[...document.querySelectorAll('[data-own-cta],.fixed a[href*="easyweek"],[data-hero-action=book]')].filter(el=>el.matches('a,button')).some(usable),
      footerCta:closing ? { opacity:closingWrap ? getComputedStyle(closingWrap).opacity : undefined, visibility:getComputedStyle(closing).visibility, usable:usable(closing) } : null,
      rig:[...document.querySelectorAll('.scissors-layer')].map(el=>({kind:el.querySelector('canvas')?'webgl':'svg',opacity:el.style.opacity,visibility:getComputedStyle(el).visibility})),
    };
  });
}

async function geometry(p) {
  return p.evaluate(() => {
    const d = s => document.querySelector(s);
    const top = el => el.getBoundingClientRect().top + scrollY;
    const hero = d('#top'), frame = hero.querySelector('[data-hero-frame]'), about = d('#about');
    const works = d('#works'), corridor = works.querySelector('.sticky')?.parentElement;
    const stencil = d('footer').firstElementChild;
    const pin = Math.max(hero.offsetHeight - frame.offsetHeight, 0);
    return {
      hero:[top(hero),pin], about:[top(hero)+pin*.62,pin*.38],
      corridor:corridor ? [top(corridor),Math.max(0,corridor.offsetHeight-corridor.firstElementChild.offsetHeight)] : null,
      footer:[top(stencil),Math.max(0,stencil.offsetHeight-stencil.firstElementChild.offsetHeight)],
      maxY:document.documentElement.scrollHeight-innerHeight,
      sections:{
        top:0, about:about.parentElement.dataset.restTop ? Number(about.parentElement.dataset.restTop)+3 : top(about)-40,
        services:top(d('#services'))-75, team:top(d('#team'))-75, works:corridor ? top(corridor)+15 : top(works)-75,
        'works-grid':top(d('#works-grid'))-75, reviews:top(d('#reviews'))-75, booking:top(d('#booking'))-75,
        contacts:top(d('#contacts'))-75, footer:document.documentElement.scrollHeight-innerHeight,
      },
    };
  });
}

(async () => {
  const browser = await ({chrome:chromium,webkit,firefox}[engine]).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});
  try {
    for (const [w,h] of sizes) {
      const target = join(out, w+'x'+h);
      ensure(target);
      const record = {width:w,height:h,browser:browser.version(),errors:[],http:[],shots:{}};
      runs.push(record);
      let context;
      try {
        const template = engine === 'webkit' ? devices[w>=768?'iPad Mini':w<=375?'iPhone SE':'iPhone 14'] : devices['Pixel 7'];
        context = await browser.newContext({
          viewport:{width:w,height:h}, deviceScaleFactor:desktop?1:2, isMobile:!desktop && engine!=='firefox', hasTouch:!desktop,
          userAgent:!desktop && engine!=='firefox'?template.userAgent:undefined, locale:'uk-UA', timezoneId:'Europe/Kyiv',
        });
        await context.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',r=>r.fulfill({ status:204 }));
        const p = await context.newPage();
        p.on('pageerror',e=>record.errors.push(e.message));
        p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))record.http.push([r.status(),new URL(r.url()).pathname]);});
        await p.goto(url,{waitUntil:'load'});
        await p.locator('#contacts').waitFor({state:'attached'});
        await p.evaluate(()=>document.fonts.ready);
        if (desktop) {
          try {
            await p.waitForFunction(()=>[...document.querySelectorAll('.scissors-layer')].some(el=>el.querySelector('canvas') && Number(el.style.opacity)>.8 && getComputedStyle(el).visibility==='visible'), null, {timeout:9500});
            record.webgl=true;
          } catch { record.webgl=false; }
        } else {
          await p.waitForTimeout(450);
        }
        record.geometry=await geometry(p);
        const screenshot = async (label,fullPage=false) => {
          await p.screenshot({path:join(target,label+'.jpg'),type:'jpeg',quality:70,scale:'css',fullPage,timeout:12000});
          record.shots[label]=await measure(p);
        };
        if (scope === 'mobile' || desktop) {
          for (const name of [...sections.slice(0,5),'works-grid',...sections.slice(5)]) {
            await jump(p, record.geometry.sections[name], name==='top'?280:660);
            await screenshot(name);
          }
          if (!desktop) {
            const gridToggle = p.locator('#works button[aria-controls="works-grid"]');
            if (await gridToggle.count()) {
              await gridToggle.evaluate(e=>e.click());
              await p.locator('#works-grid button').first().waitFor({state:'attached'});
              const gridY=await p.locator('#works-grid').evaluate(el=>el.getBoundingClientRect().top+scrollY-100);
              await jump(p,gridY,400);
              await screenshot('works-grid-expanded');
              await gridToggle.evaluate(e=>e.click());
            }
            await jump(p,0,400);
            await screenshot('full',true);
          }
        }
        if (scope !== 'mobile') {
          const sequence = scope === 'footer-probe' ? [0,30,50,60,65,70,78,100] : desktop ? [0,25,50,75,90,100] : [0,10,20,30,40,50,60,70,80,90,100];
          for (const name of scope==='footer-probe'?['footer']:['hero','about','corridor','footer']) {
            const stage = record.geometry[name];
            if (!stage?.[1]) continue;
            for (const q of sequence) {
              await jump(p,stage[0]+stage[1]*q/100,155);
              await screenshot(name+'-'+pct(q));
            }
            await jump(p,stage[0]+stage[1]*.3,240);
            await screenshot(name+'-reverse-030');
          }
        }
        assert.strictEqual(record.shots.top?.h1 ?? 1,1);
      } catch (e) {
        record.captureError=e.message;
      } finally {
        await context?.close();
        save();
      }
      const min = Object.values(record.shots).reduce((x,s)=>Math.max(x,s.document[1]-s.document[0]),0);
      console.log(phase,engine,scope,w+'x'+h,Object.keys(record.shots).length,'overflow',min,'runtime',record.errors.length,'http',record.http.length,record.captureError||'');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
