
const assert = require('node:assert/strict');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium, webkit, firefox, devices } = require(join(process.env.LOCALAPPDATA, 'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const axe = join(process.env.LOCALAPPDATA, 'npm-cache/_npx/8003d8991b0d346b/node_modules/axe-core/axe.min.js');
const [phase = 'baseline', engine = 'chrome', task = 'matrix'] = process.argv.slice(2);
const port = phase === 'baseline' ? 4420 : phase === 'trial' ? 4422 : 4423;
const url = 'http://127.0.0.1:' + port + '/';
const formUrl = 'http://127.0.0.1:' + (port + 1) + '/';
const out = join(__dirname, 'evidence', phase, engine);
mkdirSync(out, { recursive: true });
const save = (name, data) => writeFileSync(join(out, name + '.json'), JSON.stringify(data, null, 2));
const shot = (p, name) => p.screenshot({ path: join(out, name + '.jpg'), type: 'jpeg', quality: 77, scale: 'css', timeout: 7000 });
const mobile = [[320,568],[344,720],[360,640],[360,800],[375,667],[375,812],[384,832],[390,844],[393,852],[402,874],[412,915],[414,896],[430,932],[440,956],[459,850],[640,900],[767,1024],[768,1024],[820,1180],[1023,768],[1024,768]];
const desktop = [[1280,720],[1440,900],[1920,1080],[2560,1440]];
const known = new Set(['320x568','390x844','430x932','768x1024','568x320','667x375']);
const sections = ['top','about','services','team','works','reviews','booking','contacts','footer'];
const engineMap = { chrome: chromium, webkit, firefox };
const deviceFor = (w) => engine === 'webkit' ? devices[w >= 768 ? 'iPad Mini' : w <= 375 ? 'iPhone SE' : w >= 430 ? 'iPhone 15 Pro Max' : 'iPhone 14'] : devices[w >= 410 ? 'Pixel 7' : 'Galaxy S9+'];

function listen(p, records) {
  p.on('pageerror', error => records.errors.push(error.message));
  p.on('console', msg => {
    if (/^(error|warning)$/.test(msg.type())) {
      const value = msg.text();
      if (!/Software WebGL|GPU stall|swiftshader|third-party cookie|Tracking Prevention|Cookie “|reCAPTCHA/i.test(value)) records.console.push(value);
    }
  });
  p.on('response', response => {
    if (response.status() >= 400 && response.url().startsWith('http://127.0.0.1:')) records.http.push([response.status(),new URL(response.url()).pathname]);
  });
  p.on('requestfailed', request => {
    if (request.url().startsWith('http://127.0.0.1:') && !/ERR_ABORTED|NS_BINDING_ABORTED|cancelled/.test(request.failure()?.errorText)) {
      records.http.push([request.failure()?.errorText,new URL(request.url()).pathname]);
    }
  });
}
async function context(browser, w, h, options = {}) {
  const device = deviceFor(w);
  const touch = options.touch !== false;
  const c = await browser.newContext({
    viewport: { width:w, height:h }, deviceScaleFactor: touch ? options.dpr ?? 2 : 1,
    isMobile: touch && engine !== 'firefox', hasTouch: touch, userAgent: touch && engine !== 'firefox' ? device.userAgent : undefined,
    locale:'uk-UA', timezoneId:'Europe/Kyiv', reducedMotion:options.reducedMotion ?? 'no-preference',
  });
  await c.route(u => ['http:','https:'].includes(u.protocol) && !['127.0.0.1','localhost'].includes(u.hostname), async route => {
    const req = route.request();
    const target = new URL(req.url());
    if (target.hostname === 'audit.invalid' && options.mock) return options.mock(route, target);
    if (req.isNavigationRequest()) return route.fulfill({ contentType: 'text/html', body: '<title>Local audit fixture</title><p>External navigation intercepted.</p>' });
    return route.fulfill({ status: 204, body: '' });
  });
  return c;
}
async function ready(p, path = url) {
  await p.goto(path, { waitUntil:'domcontentloaded' });
  await p.locator('#contacts').waitFor({ state:'attached' });
  await p.evaluate(async () => { await document.fonts.ready; });
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function probe(p) {
  return p.evaluate(() => {
    const out = r => [r.left,r.top,r.width,r.height].map(n => Math.round(n * 10) / 10);
    const visible = e => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === 'visible';
    };
    const usable = e => {
      if (!visible(e) || e.closest('[aria-hidden="true"],[inert]')) return false;
      const r = e.getBoundingClientRect();
      return r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && r.left >= -0.5 && r.right <= innerWidth + 0.5 &&
        !!e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));
    };
    const heroBook = document.querySelector('#top [data-own-cta]:is(a,button),#top a:has([data-own-cta]),#top button:has([data-own-cta])');
    const headings = [...document.querySelectorAll('main :is(h1,h2,h3,summary),footer h2')].filter(e => visible(e) && !e.closest('[aria-hidden=true]'));
    const panel = [...document.querySelectorAll('main section[id], footer')].map(e => [e.id || 'footer',e.offsetHeight,e.scrollWidth-e.clientWidth]);
    const clip = headings.filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 2).map(e => [e.closest('section')?.id,e.textContent.trim().slice(0,55),e.scrollWidth-e.clientWidth]);
    const title = document.querySelector('h1');
    return {
      viewport: [innerWidth,innerHeight], width: [document.documentElement.clientWidth,document.documentElement.scrollWidth,document.body.scrollWidth],
      y: Math.round(scrollY), pin: document.querySelector('[data-hero-frame]')?.clientHeight,
      cta: heroBook ? out(heroBook.getBoundingClientRect()) : null, heroHit: !!heroBook && usable(heroBook),
      globalHit: [heroBook, ...document.querySelectorAll('.fixed [data-own-cta],.fixed a[href*="easyweek"]')].some(e => e && usable(e)),
      clip, panel, title: title ? out(title.getBoundingClientRect()) : null,
    };
  });
}
async function gotoY(p,y) {
  await p.evaluate(y => window.scrollTo({top:y, behavior:'instant'}),y);
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
}
async function sectionY(p, id) {
  return p.evaluate(id => {
    const el = id === 'footer' ? document.querySelector('footer') : document.getElementById(id);
    return Math.max(0, el.parentElement.dataset.restTop ? Number(el.parentElement.dataset.restTop) : scrollY + el.getBoundingClientRect().top - 72);
  },id);
}

async function matrix(browser, records) {
  const output = [];
  const widths = task === 'desktop' ? desktop : mobile;
  for (const [w,h] of widths) {
    const c = await context(browser,w,h,{touch:task!=='desktop'});
    const p = await c.newPage(); listen(p, records);
    try {
      await ready(p);
      output.push({kind:'direct',requested:[w,h],...await probe(p)});
      if (task === 'desktop' || known.has(w+'x'+h)) {
        await shot(p,w+'x'+h+'-top');
        if (task === 'desktop') {
          for (const id of ['about','works','footer']) {
            const y = await sectionY(p,id); await gotoY(p,y + (id==='works'?200:0)); await p.waitForTimeout(380);
            await shot(p,w+'x'+h+'-'+id);
          }
        }
      }
      if (task === 'matrix' && w < 1023) {
        await p.setViewportSize({width:h,height:w});
        await p.waitForTimeout(140);
        output.push({kind:'rotated',requested:[h,w],...await probe(p)});
        if (known.has(h+'x'+w)) await shot(p,h+'x'+w+'-top');
      }
    } catch (error) {
      output.push({requested:[w,h],error:error.message});
    } finally { await c.close(); save(task,output); }
    if (task==='matrix' && w < 1023) {
      const landscape = await context(browser,h,w,{dpr:2});
      const p = await landscape.newPage(); listen(p,records);
      try {
        await ready(p);
        output.push({kind:'direct-landscape',requested:[h,w],...await probe(p)});
      } catch (error) { output.push({kind:'direct-landscape',requested:[h,w],error:error.message}); }
      finally { await landscape.close(); save(task,output); }
    }
  }
  console.log(engine,phase,task,output.length,JSON.stringify(output.filter(x => x.error || x.clip.length || x.width[1]>x.width[0] || !x.heroHit).map(o=>[o.kind,o.requested,o.heroHit,o.width,o.clip,o.error])));
}

async function axeRun(p, name) {
  if (!await p.evaluate(() => !!window.axe)) await p.addScriptTag({path:axe});
  const results = await p.evaluate(async () => {
    const config = { runOnly: { type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] } };
    const { violations, incomplete, passes } = await axe.run(document,config);
    const items = data => data.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html.slice(0,240)}))}));
    return { violations:items(violations), incomplete:items(incomplete), rulesPassed:passes.length };
  });
  save('axe-' + name, results);
  return results.violations.map(v=>[v.id,v.nodes.length]);
}
async function typical(browser, records) {
  const c = await context(browser,390,844,{dpr:3});
  const p = await c.newPage(); listen(p, records);
  const checks = {};
  const run = async (name,fn) => { try { checks[name] = await fn(); } catch (e) { checks[name] = { error: e.message }; } save('checks',checks); };
  const active = () => p.evaluate(() => { const e=document.activeElement;return [e.tagName,e.id,e.getAttribute('aria-label'),e.closest('[aria-hidden="true"],[inert]') !== null,e.getBoundingClientRect().top]; });
  const wrap = p.locator('[role=dialog]:visible');
  const target = p.locator('header button[aria-controls]');
  await ready(p); p.setDefaultTimeout(4200);
  await run('cut',async()=>{
    const states=[];
    const pin=await sectionY(p,'about');
    const top = p.locator('#top');
    for (const fraction of [0,0.16,0.32,0.47,0.62,0.78,0.95,1,1.2,0.64,0.19,0]) {
      const y=Math.round(pin*fraction); await gotoY(p,y); await p.waitForTimeout(170);
      const data=await p.evaluate(()=>{
        const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom}};
        const heroRect=rect(document.querySelector('[data-hero-frame]'));
        const links = [...document.querySelectorAll('#top :is(a[href],button)')].map(e=>{
          const r=rect(e);
          const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
          return { label:e.textContent.trim()||e.getAttribute('aria-label'), rect:r, hit:e.contains(document.elementFromPoint(x,y)),
            hidden:!!e.closest('[aria-hidden=true],[inert]'), tab:e.tabIndex };
        });
        const planes=[...document.querySelectorAll('[data-portal]')].map(e=>[e.dataset.portal,getComputedStyle(e).transform,rect(e)]);
        return { scrollY,heroRect,links,planes, canvas:!!document.querySelector('.scissors-layer canvas') };
      });
      states.push({fraction,...data});
      if ([.32,.47,.62,.78,.95,1.2].includes(fraction)) await shot(p,'cut-'+fraction);
    }
    return states;
  });
  await run('scroll sections',async()=>{
    const info = [];
    for (const id of sections.slice(1)) {
      await gotoY(p,await sectionY(p,id)+(id==='works'?350:0)); await p.waitForTimeout(460);
      info.push([id, await p.evaluate(id=>{const e=id==='footer'?document.querySelector('footer'):document.getElementById(id);const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.width),document.documentElement.scrollWidth];},id)]);
      await shot(p,id);
    }
    return info;
  });
  await run('menu',async()=>{
    await gotoY(p,260);
    await target.tap();
    await wrap.waitFor();
    await p.waitForTimeout(380);
    const opened = await active();
    const behind = await p.locator('main').evaluate(e=>e.inert);
    await p.keyboard.press('Shift+Tab'); const wrapLast = await active();
    await p.keyboard.press('Tab'); const wrapFirst = await active();
    await p.waitForTimeout(650);
    const menuAxe = await axeRun(p,'menu');
    await p.keyboard.press('Escape'); await wrap.waitFor({state:'hidden'});
    const restored = await active();
    assert.equal(await target.evaluate(e=>document.activeElement===e),true,'Escape focus should return to menu toggle');
    await target.tap(); await wrap.getByRole('link',{name:'Послуги',exact:true}).tap();
    await wrap.waitFor({state:'hidden'}); await p.waitForTimeout(800);
    const arrival = await active();
    const sectionTop = await p.locator('#services').evaluate(e=>Math.round(e.getBoundingClientRect().top));
    return { opened, behind, wrapLast, wrapFirst, menuAxe, restored, arrival, sectionTop, hash:new URL(p.url()).hash, locked:await p.evaluate(()=>document.documentElement.style.overflow) };
  });
  await run('landing axe',async()=>{
    await gotoY(p,0); await p.waitForTimeout(400);
    return axeRun(p,'landing');
  });
  await run('malformed hash',async()=>{
    await ready(p,url+'#%E0%A4%A');
    return { main:await p.locator('main').count(), error:records.errors.at(-1), body:(await p.locator('body').innerText()).slice(0,35) };
  });
  await run('reduced motion',async()=>{
    await ready(p,url); await gotoY(p,await sectionY(p,'works')+200);
    await p.emulateMedia({reducedMotion:'reduce'}); await p.waitForTimeout(360);
    const reduced = await p.evaluate(()=>({ h:document.getElementById('top').offsetHeight, gallery:document.querySelectorAll('#works-grid button').length, canvas:document.querySelectorAll('.scissors-layer canvas').length, y:scrollY }));
    await p.emulateMedia({reducedMotion:'no-preference'}); await p.waitForTimeout(410);
    const normal = await p.evaluate(()=>({ h:document.getElementById('top').offsetHeight, gallery:document.querySelectorAll('#works-grid button').length, y:scrollY }));
    return {reduced,normal};
  });
  await c.close();
  console.log(engine,phase,task,JSON.stringify(Object.fromEntries(Object.entries(checks).filter(([k])=>k!=='cut').map(([k,v])=>[k,v]))));
}


async function regressions(browser, records) {
  const c = await context(browser,320,568);
  const p = await c.newPage(); listen(p, records);
  const checks={};
  await p.goto(url+'#%E0%A4%A',{waitUntil:'load'});
  await p.waitForTimeout(280);
  checks.invalidHash = { main:await p.locator('main').count(), error:records.errors.at(-1) };
  await p.goto('about:blank');
  await ready(p,url+'#%61bout');
  await p.waitForTimeout(350);
  checks.encodedHash = await p.evaluate(()=>[location.hash,document.activeElement.id]);
  await ready(p);
  await gotoY(p,await sectionY(p,'team')+80);
  checks.nameClipping = (await probe(p)).clip;
  await gotoY(p,await sectionY(p,'about')+400);
  checks.amenities = await p.locator('#about ul').evaluate(e=>({tab:e.tabIndex,scroll:e.scrollWidth-e.clientWidth}));
  await p.setViewportSize({width:390,height:844});
  await p.goto('about:blank');
  await ready(p);
  const pin = await sectionY(p,'about');
  checks.cut = [];
  for (const fraction of [.32,.46,.57,.68,.79,.9]) {
    await gotoY(p,Math.round(pin*fraction)); await p.waitForTimeout(390);
    checks.cut.push(await p.evaluate(fraction=>{
      const all=[...document.querySelectorAll('a[href*="easyweek"]')];
      const hit=e=>{const r=e.getBoundingClientRect(); return r.width>0&&r.top>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
      const a11y=e=>!e.closest('[inert],[aria-hidden=true]')&&e.tabIndex>=0&&getComputedStyle(e).visibility==='visible';
      const original=document.querySelector('#top a[href*="easyweek"]');
      return {fraction,y:scrollY,booking:all.filter(hit).map(e=>[e.closest('section')?.id||'fixed',a11y(e)]),heroOriginal:{hit:hit(original),tab:a11y(original)}};
    },fraction));
  }
  await p.addStyleTag({content:':root{font-size:200%}'});
  await gotoY(p,0); await p.waitForTimeout(360);
  checks.largeText = await probe(p);
  await shot(p,'320-large-text');
  await c.close();
  save('regressions',checks);
  console.log(engine,phase,'regressions',JSON.stringify({...checks,largeText:{clip:checks.largeText.clip,cta:checks.largeText.cta,heroHit:checks.largeText.heroHit}}));
}


async function booking(browser, records) {
  let calls = [], busyFailed = true, posts = 0;
  const mock = async (route, target) => {
    const method = route.request().method();
    const action = target.searchParams.get('action');
    calls.push(method==='POST' ? 'submit' : action);
    const answer = json => route.fulfill({json, headers:{'access-control-allow-origin':'*'}});
    if(method==='POST') {
      posts++;
      await new Promise(resolve=>setTimeout(resolve,600));
      return answer(posts===1?{ok:false,error:'slot_taken'}:posts===2?{ok:false,error:'busy'}:{ok:true});
    }
    if(action==='busy' && busyFailed) return answer({ok:false,error:'busy'});
    return answer({ok:true,busy:[],reviews:[]});
  };
  const c = await context(browser,320,568,{reducedMotion:'reduce',mock});
  const p = await c.newPage(); listen(p,records); p.setDefaultTimeout(6500);
  const data={};
  try {
    await p.clock.setFixedTime(new Date('2026-11-30T08:00:00Z'));
    await ready(p,formUrl+'#booking');
    const f=p.locator('#booking form'),submit=f.locator('[type=submit]');
    await submit.tap();
    data.invalid=await f.locator('[data-invalid=true]').count();
    data.invalidFocus=await p.evaluate(()=>document.activeElement.name);
    assert.ok(data.invalid>=4);
    await f.locator('label:has(input[name=barber])').first().tap();
    await f.getByRole('combobox').tap();
    await f.getByRole('option').first().tap();
    data.initialFailureSlots=await f.locator('[name=time]').count();
    assert.equal(data.initialFailureSlots,0);
    busyFailed=false;
    await f.getByRole('button',{name:/перевірити|повторити|спробувати/i}).first().tap();
    await f.locator('label:has(input[name=time])').first().waitFor();
    const calendar=f.locator('[aria-controls=booking-date-picker]');
    await calendar.tap();
    await f.locator('#booking-date-picker button').last().tap();
    await f.locator('label:has(input[name=date])').first().tap();
    data.calendarClosed=await calendar.getAttribute('aria-expanded');
    const slot = f.locator('label:has(input[name=time])');
    await slot.first().tap();
    const name=f.locator('[name=name]'),phone=f.locator('[name=phone]');
    await name.fill('Тест Аудит');
    await phone.fill('0500000000');
    data.phone=await phone.evaluate(e=>({type:e.type,autocomplete:e.autocomplete,fontSize:getComputedStyle(e).fontSize}));
    await submit.tap();
    await submit.isDisabled().then(disabled=>assert.equal(disabled,true));
    const box=await submit.boundingBox();
    if (box && engine!=='firefox') await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await f.locator('[name=time]:checked').waitFor({state:'detached'});
    assert.equal(posts,1);
    data.duplicatePosts=posts;
    data.retained=[await name.inputValue(),await phone.inputValue()];
    await slot.nth(1).tap();
    await submit.tap();
    await f.locator('a[href^="tel:"]').waitFor();
    data.errorPhone=await f.locator('a[href^="tel:"]').count();
    await submit.tap();
    await f.waitFor({state:'detached'});
    data.success=await p.locator('#booking').innerText();
    data.posts=posts;
    data.axe=await axeRun(p,'booking-success');
    await shot(p,'receipt');
    await p.locator('#booking button').last().tap();
    data.again=[await name.inputValue(),await phone.inputValue()];
    data.formAxe=await axeRun(p,'booking-form');
    await shot(p,'booking-form');
  } catch(e) { data.error=e.message; }
  finally { data.calls=calls; await c.close(); save('booking',data); console.log(engine,phase,'booking',JSON.stringify(data)); }
}
async function journeys(browser, records) {
  const c=await context(browser,390,844);
  const p=await c.newPage(); listen(p,records); p.setDefaultTimeout(5500);
  const info={};
  const run=async (id, fn)=>{ try {info[id]=await fn();} catch(e){info[id]={error:e.message};} save('journeys',info); };
  const go=async id=>{await gotoY(p,await sectionY(p,id));await p.waitForTimeout(600);};
  const dialog=p.locator('[role=dialog]:visible');
  await ready(p);
  await run('amenities keyboard',async()=>{
    await gotoY(p,await sectionY(p,'about')+560);
    const list=p.locator('#about ul');
    const data=await list.evaluate(e=>({tab:e.tabIndex, width:e.clientWidth, scroll:e.scrollWidth}));
    if(data.tab===0){await list.focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(270);}
    return {...data,left:await list.evaluate(e=>e.scrollLeft)};
  });
  await run('services and EasyWeek link',async()=>{
    await go('services');
    const row=p.locator('#services details').first();
    await row.locator('summary').tap();
    assert.equal(await row.evaluate(e=>e.open),true);
    const serviceButton=row.locator('a[href*="easyweek"]').first();
    const expected=await serviceButton.getAttribute('href');
    const popupPromise=p.waitForEvent('popup');
    await serviceButton.tap();
    const popup=await popupPromise;await popup.waitForLoadState('domcontentloaded');
    const actual=popup.url();await popup.close();
    assert.equal(actual,expected);
    await row.locator('summary').tap();
    return {url:actual, collapsed:!await row.evaluate(e=>e.open)};
  });
  await run('mobile menu repeated and rotation',async()=>{
    const menu=p.getByRole('button',{name:'Меню',exact:true});
    for(let i=0;i<3;i++){
      await menu.tap();
      await dialog.waitFor();
      await p.keyboard.press('Escape'); await dialog.waitFor({state:'hidden'});
      assert.equal(await menu.evaluate(e=>document.activeElement===e),true);
    }
    await menu.tap();
    await p.setViewportSize({width:1180,height:820});
    await p.locator('#mobile-menu').waitFor({state:'detached'});
    const unlocked=await p.evaluate(()=>[document.documentElement.style.overflow,document.querySelector('main').inert]);
    await p.setViewportSize({width:390,height:844});
    return {closed:await dialog.count()===0,unlocked};
  });
  await run('barber profile',async()=>{
    await go('team');
    const opener=p.locator('#team button[aria-haspopup=dialog]').first();
    await opener.tap();
    await dialog.waitFor(); await p.waitForTimeout(800);
    const initial=await p.evaluate(()=>document.activeElement.getAttribute('aria-label'));
    const title=await dialog.locator('h2').textContent();
    const strip=dialog.locator('button[aria-controls]').filter({hasNot:dialog.locator('h2')});
    const profileAxe=await axeRun(p,'profile');
    await shot(p,'profile');
    await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
    const restored=await opener.evaluate(e=>document.activeElement===e);
    return {initial,title,profileAxe,restored};
  });
  await run('corridor grid, lightbox and profile handoff',async()=>{
    await go('works');
    const jump=p.locator('#works button').filter({hasText:/перейти|усі роботи|до сітки/i}).first();
    await jump.tap();
    const grid=p.locator('#works-grid');
    const items=grid.locator('button');
    const expanded=await items.count();
    assert.ok(expanded>=6,'grid jumped and expanded');
    const opener=items.first();
    await opener.tap();
    await dialog.waitFor();
    const count=dialog.locator('p[aria-live=polite]').first();
    const before=await count.textContent();
    await p.keyboard.press('ArrowRight');
    const next=await count.textContent();
    assert.notEqual(next,before);
    await p.waitForTimeout(500);
    const lightboxAxe=await axeRun(p,'lightbox');
    await shot(p,'lightbox');
    await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
    const focusBack=await opener.evaluate(e=>document.activeElement===e);
    await opener.tap();await dialog.waitFor();
    await dialog.getByRole('button',{name:/профіль майстра/i}).tap();
    await p.locator('[role=dialog][aria-labelledby]').waitFor();
    await p.waitForFunction(() => document.activeElement.closest('[role=dialog][aria-labelledby]'));
    await p.keyboard.press('Escape'); await dialog.waitFor({state:'hidden'});
    const nestedFocus=await opener.evaluate(e=>document.activeElement===e);
    await p.locator('#works button[aria-controls=works-grid]').tap();
    return {expanded,collapsed:await items.count(),before,next,focusBack,nestedFocus,lightboxAxe};
  });
  await run('scroll restoration and toolbar',async()=>{
    await go('about');
    const pin=await sectionY(p,'about');
    await gotoY(p,Math.round(pin*.57));await p.waitForTimeout(320);
    const across = [await p.evaluate(()=>window.scrollY)];
    await p.setViewportSize({width:390,height:742});await p.waitForTimeout(270);across.push(await p.evaluate(()=>scrollY));
    await p.setViewportSize({width:390,height:844});await p.waitForTimeout(270);across.push(await p.evaluate(()=>scrollY));
    await go('reviews');await gotoY(p,await sectionY(p,'reviews')+120);await p.waitForTimeout(320);
    const before=await p.evaluate(()=>scrollY);
    const reloadStarted = Date.now();
    await p.reload();
    await p.waitForFunction(y => Math.abs(scrollY-y)<4,before);
    const reloadMs = Date.now()-reloadStarted;
    const reload=await p.evaluate(()=>scrollY);
    await p.goto('about:blank');
    const backStarted = Date.now();
    await p.goBack({waitUntil:'domcontentloaded'});
    await p.waitForFunction(y => Math.abs(scrollY-y)<4,before);
    return {across,before,reload,back:await p.evaluate(()=>scrollY),reloadMs,backMs:Date.now()-backStarted};
  });
  await run('missing image',async()=>{
    await p.route('**/images/hero.webp',route=>route.abort('failed'));
    await p.goto('about:blank');await ready(p);
    await p.waitForTimeout(330);
    const missing=await p.locator('#top [role=img]').count();
    return {missingFallback:missing, heading:await p.locator('#top h1').isVisible(), heroCta:(await probe(p)).heroHit};
  });
  await run('safe area and text stress',async()=>{
    await p.unroute('**/images/hero.webp');await p.goto('about:blank');await p.setViewportSize({width:568,height:320});await ready(p);
    await p.addStyleTag({content:':root{--safe-left: 44px; --safe-right: 44px; --safe-top: 20px;}'});
    await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
    await p.waitForTimeout(650);
    const safe=await p.evaluate(()=>{
      const header=document.querySelector('header');
      const menu=header.querySelector('button');
      const m=menu.getBoundingClientRect();
      const hero=document.querySelector('#top h1').getBoundingClientRect();
      return {header:header.offsetHeight,menu:[m.top,m.right],hero:[hero.left,hero.right],viewport:[innerWidth,innerHeight]};
    });
    await p.getByRole('button',{name:'Меню',exact:true}).tap();
    await dialog.getByRole('link',{name:'Послуги',exact:true}).tap();
    await dialog.waitFor({state:'hidden'});await p.waitForTimeout(800);
    safe.anchor=await p.locator('#services').evaluate(e=>Math.round(e.getBoundingClientRect().top));
    await p.goto('about:blank');await p.setViewportSize({width:320,height:568});await ready(p);
    await p.addStyleTag({content:':root{font-size:200%}'});
    await p.waitForTimeout(400);
    const zoom=await probe(p);
    await shot(p,'320-text-200');
    return {safe,zoom:{width:zoom.width,clip:zoom.clip,cta:zoom.cta,globalHit:zoom.globalHit,normalFlow:!(await p.locator('[data-hero-underlay]').count())}};
  });
  await c.close(); console.log(engine,phase,'journeys',JSON.stringify(info));
}

(async()=>{
  const records={errors:[],console:[],http:[]};
  const browser=await engineMap[engine].launch(engine==='chrome'?{ headless:true, channel:'chrome',args:['--disable-background-timer-throttling','--no-first-run','--no-default-browser-check'] }:{ headless:true });
  try {
    console.log(engine,browser.version(),phase,task);
    if (task==='matrix'||task==='desktop') await matrix(browser,records);
    else if(task==='flows') await typical(browser,records);
    else if(task==='regressions') await regressions(browser,records);
    else if(task==='booking') await booking(browser,records);
    else if(task==='journeys') await journeys(browser,records);
  } finally { await browser.close(); save('records-'+task,records); console.log('records',JSON.stringify(records)); }
})().catch(error=>{console.error(error);process.exitCode=1});





