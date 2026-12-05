const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {chromium,devices}=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const phase=process.argv[2]||'after';
const url='http://127.0.0.1:'+(phase==='before'?4420:4423)+'/';
const out=join(__dirname,process.argv[4] || 'stress',phase);
fs.mkdirSync(out,{recursive:true});
const results={};
const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
const shot=(p,name)=>p.screenshot({path:join(out,name+'.jpg'),type:'jpeg',quality:75,scale:'css'});
const run=async(name,fn)=>{
  if (process.argv[3] && !name.includes(process.argv[3])) return;
  try {results[name]=await fn();} catch(e){results[name]={error:e.message};}
  fs.writeFileSync(join(out,'checks.json'),JSON.stringify(results,null,2));
  console.log(phase,name,JSON.stringify(results[name]).slice(0,2000));
};
const y=(p,top)=>p.evaluate(top=>scrollTo({top,behavior:'instant'}),top);
const getPin=(p)=>p.evaluate(()=>document.querySelector('#top').offsetHeight-document.querySelector('[data-hero-frame]').offsetHeight);
const liveCanvas=(p)=>p.waitForFunction(()=>[...document.querySelectorAll('.scissors-layer')].some(e=>e.querySelector('canvas')&&getComputedStyle(e).visibility==='visible'&&Number(e.style.opacity)>0.7),null,{timeout:12000});
const noExternal = route => route.fulfill({contentType:'text/html',body:'<title>External link captured in lab</title>'});
const errorsOf=p=>{const list=[];p.on('pageerror',e=>list.push(e.message));return list;};
const waitFrames=(p,ms=150)=>p.waitForTimeout(ms);

async function context(b) {
  const c=await b.newContext({...devices['Pixel 7'],viewport:{width:390,height:844},deviceScaleFactor:2,locale:'uk-UA',timezoneId:'Europe/Kyiv'});
  await c.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',noExternal);
  return c;
}
async function open(c, ready='load') {
  const p=await c.newPage();
  await p.goto(url,{waitUntil:ready});
  await p.locator('#contacts').waitFor({state:'attached'});
  await p.evaluate(()=>document.fonts.ready);
  return p;
}

(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try {
    if(phase==='after') await run('shell navigation and focus during delayed JavaScript',async()=>{
      const c=await context(b);
      try {
        let release;
        const gate=new Promise(resolve=>{release=resolve;});
        await c.route('**/assets/index-*.js',async r=>{await gate;await r.continue();});
        const p=await c.newPage();
        const errors=errorsOf(p);
        await p.goto(url,{waitUntil:'commit'});
        const shell=p.locator('[data-initial-hero]');
        await shell.locator('h1').waitFor();
        const book=shell.locator('[data-hero-action=book]');
        await book.focus();
        const href=await book.getAttribute('href');
        const popupPending=p.waitForEvent('popup');
        await book.tap();
        const popup=await popupPending;
        await popup.waitForLoadState('domcontentloaded');
        assert.equal(popup.url(),href);
        await popup.close();
        await book.focus();
        await shot(p,'shell-delayed');
        release();
        await shell.waitFor({state:'detached'});
        await p.waitForFunction(()=>document.activeElement.dataset.heroAction==='book');
        const same=await p.evaluate(()=>document.activeElement.dataset.heroAction);
        assert.equal(await p.locator('h1').count(),1);
        return {same,href,errors};
      } finally {await c.close();}
    });
    if(phase==='after') await run('anchor before JavaScript starts',async()=>{
      const c=await context(b);
      try {
        let release;
        const gate=new Promise(resolve=>{release=resolve;});
        await c.route('**/assets/index-*.js',async r=>{await gate;await r.continue();});
        const p=await c.newPage();
        await p.goto(url,{waitUntil:'commit'});
        await p.locator('[data-initial-hero] [data-hero-action=services]').tap();
        assert.equal(new URL(p.url()).hash,'#services');
        release();
        await p.waitForFunction(()=>document.activeElement.id==='services');
        return await p.evaluate(()=>({hash:location.hash,focus:document.activeElement.id,top:document.activeElement.getBoundingClientRect().top}));
      } finally {await c.close();}
    });
    await run('handoff while the cut is moving and recovery after context loss',async()=>{
      const c=await context(b);
      try {
        await c.addInitScript(()=>{
          const getContext=HTMLCanvasElement.prototype.getContext;
          window.__contexts=[];
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            const gl=getContext.call(this,type,...args);
            if (type==='webgl2'&&gl&&!window.__contexts.includes(gl)) window.__contexts.push(gl);
            return gl;
          };
          window.__rigFrames=[];
          const snap=()=>{
            const n=[...document.querySelectorAll('.scissors-layer')].map(e=>{
              const v=getComputedStyle(e).visibility==='visible'&&Number(e.style.opacity)>0.15;
              return {kind:e.querySelector('canvas')?'webgl':'svg',v,opacity:e.style.opacity};
            });
            const sig=JSON.stringify(n);
            if (window.__rigFrames.at(-1)?.sig!==sig) window.__rigFrames.push({time:Math.round(performance.now()),y:Math.round(scrollY),n,sig});
            requestAnimationFrame(snap);
          };
          requestAnimationFrame(snap);
        });
        const p=await c.newPage();
        const errors=errorsOf(p);
        const failed=[];
        p.on('requestfailed',r=>failed.push([new URL(r.url()).pathname,r.failure()?.errorText]));
        const chunk=/\/assets\/(?:Scissors3D|three\.module).*\.js/;
        let release;
        const gate=new Promise(resolve=>{release=resolve;});
        await p.route(chunk,async r=>{await gate;await r.continue();});
        await p.goto(url,{waitUntil:'domcontentloaded'});
        await p.locator('#contacts').waitFor({state:'attached'});
        const pin=await getPin(p);
        await y(p,pin*.22);
        await waitFrames(p,430);
        const pre=await p.evaluate(()=>window.__rigFrames.at(-1));
        await shot(p,'svg-during-cut');
        release();
        for (const fraction of [.29,.32,.39,.35,.3]) {await y(p,pin*fraction);await waitFrames(p,130);}
        await liveCanvas(p);
        const active=await p.evaluate(()=>window.__rigFrames.at(-1));
        await shot(p,'webgl-during-cut');
        const loss=await p.evaluate(()=>!!window.__contexts.find(gl=>gl.canvas.isConnected)?.getExtension('WEBGL_lose_context')?.loseContext || false);
        if (loss) {
          await p.evaluate(()=>window.__contexts.find(gl=>gl.canvas.isConnected).getExtension('WEBGL_lose_context').loseContext());
          await p.waitForFunction(()=>document.querySelector('.scissors-layer svg')&&!document.querySelector('.scissors-layer canvas'));
        }
        await waitFrames(p,220);
        await shot(p,'svg-after-context-loss');
        const resources=await p.evaluate(()=>window.__contexts.map(gl=>({lost:gl.isContextLost(),attached:gl.canvas.isConnected,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight})));
        const frames=await p.evaluate(()=>window.__rigFrames.map(({sig,...v})=>v));
        const start=frames.findIndex(x=>x.n.some(v=>v.v));
        const gaps=frames.slice(start).filter(x=>!x.n.some(v=>v.v)).length;
        const duplicates=frames.filter(x=>x.n.filter(v=>v.v).length>1).length;
        if(phase==='after') {
          assert.equal(pre.n.some(e=>e.kind==='svg'&&e.v),true);
          assert.equal(active.n.some(e=>e.kind==='webgl'&&e.v),true);
          assert.equal(duplicates,0);
          assert.equal(gaps,0);
          assert.deepEqual(errors,[]);
        }
        return {pin,pre,active,loss,resources,gaps,duplicates,frames,errors,failed};
      } finally {await c.close();}
    });
    await run('disabled WebGL and failed 3D import',async()=>{
      const outcomes=[];
      for(const fail of ['no-context','chunk-404','model-404']){
        const c=await context(b);
        try{
          if(fail==='no-context') await c.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args);};});
          if(fail==='chunk-404') await c.route(/\/assets\/(?:Scissors3D|three\.module).*\.js/,r=>r.fulfill({status:404,body:'simulated missing chunk'}));
          if(fail==='model-404') await c.route('**/models/*.glb',r=>r.fulfill({status:404,body:'simulated missing asset'}));
          const p=await open(c);
          const errors=errorsOf(p);
          await p.waitForTimeout(1900);
          await y(p,(await getPin(p))*.28);
          await waitFrames(p,320);
          const state=await p.evaluate(()=>({h1:!!document.querySelector('h1'),booking:!!document.querySelector('#booking a, #booking button'),rigs:[...document.querySelectorAll('.scissors-layer')].map(e=>[!!e.querySelector('canvas'),e.style.opacity,getComputedStyle(e).visibility])}));
          assert.ok(state.h1&&state.booking);
          assert.ok(state.rigs.some(([canvas,opacity])=>!canvas&&Number(opacity)>0.15));
          assert.deepEqual(errors,[]);
          outcomes.push({fail,...state,errors});
        } finally {await c.close();}
      }
      return outcomes;
    });
    await run('fast, reverse and interrupted scroll, rotate, reload, back and forward',async()=>{
      const c=await context(b);
      try {
        await c.route('**/audit-away.html',r=>r.fulfill({contentType:'text/html',body:'<title>Local history fixture</title>'}));
        const p=await c.newPage();
        const errors=errorsOf(p);
        await p.goto(url);
        await p.locator('#contacts').waitFor({state:'attached'});
        const original=await getPin(p);
        for(const frac of [.1,.6,.92,.81,.05,.46]) {await y(p,original*frac);await waitFrames(p,40);}
        await waitFrames(p,420);
        const before=await p.evaluate(()=>scrollY);
        await p.setViewportSize({width:568,height:320});
        await waitFrames(p,500);
        const wide={pin:await getPin(p),y:await p.evaluate(()=>scrollY),size:await p.evaluate(()=>[innerWidth,innerHeight])};
        await shot(p,'rotation-during-cut');
        await p.setViewportSize({width:390,height:844});
        await waitFrames(p,500);
        const after=await p.evaluate(()=>scrollY);
        await p.reload();
        await p.locator('#contacts').waitFor({state:'attached'});
        await waitFrames(p,500);
        const reload=await p.evaluate(()=>scrollY);
        await p.goto(url+'audit-away.html');
        await p.goBack();
        await p.locator('#contacts').waitFor({state:'attached'});
        await waitFrames(p,400);
        const back=await p.evaluate(()=>scrollY);
        await p.goForward();
        const forward=new URL(p.url()).pathname;
        assert.equal(forward,'/audit-away.html');
        assert.ok(Math.abs(reload-after)<5&&Math.abs(back-after)<5);
        assert.ok(Math.abs(wide.y/wide.pin-before/original)<.03&&Math.abs(after-before)<5);
        assert.deepEqual(errors,[]);
        return {original,before,wide,after,reload,back,forward,errors};
      } finally {await c.close();}
    });
    await run('book during cut, rapid dialog cycles and interrupted lightbox',async()=>{
      const c=await context(b);
      try {
        const p=await open(c);
        const errors=errorsOf(p);
        const pin=await getPin(p);
        const taps=[];
        for(const frac of [.21,.49,.79]){
          await y(p,pin*frac);
          await waitFrames(p,480);
          const hit=await p.evaluate(()=>{
            const el=[...document.querySelectorAll('a[href*="easyweek"]')].find(e=>{
              const b=e.getBoundingClientRect();
              return !e.closest('[inert],[aria-hidden=true]')&&b.top>=0&&b.bottom<=innerHeight&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
            });
            if (!el) return null;
            const r=el.getBoundingClientRect();
            return [r.x+r.width/2,r.y+r.height/2,el.closest('#top')?'hero':'sticky'];
          });
          assert.ok(hit,'booking is available at '+frac);
          const popupPromise=p.waitForEvent('popup');
          await p.touchscreen.tap(hit[0],hit[1]);
          const popup=await popupPromise;
          await popup.waitForLoadState('domcontentloaded');
          taps.push([frac,hit[2],new URL(popup.url()).hostname]);
          await popup.close();
        }
        const toggle=p.locator('header button[aria-controls]');
        const dialog=p.locator('[role=dialog]');
        for(let i=0;i<5;i++) {
          await toggle.tap();
          await dialog.waitFor();
          await p.keyboard.press('Escape');
          await dialog.waitFor({state:'detached'});
          assert.ok(await toggle.evaluate(e=>document.activeElement===e));
        }
        const jump=async(id)=>{
          await toggle.tap();await dialog.locator('a[href="#'+id+'"]').tap();
          await dialog.waitFor({state:'detached'});await waitFrames(p,700);
          assert.equal(await p.evaluate(()=>document.activeElement.id),id);
        };
        let profile;
        await jump('team');
        const barber=p.locator('#team button[aria-haspopup=dialog]').first();
        for(let i=0;i<4;i++){
          await barber.tap();await dialog.waitFor();
          if(i===0) profile=await dialog.locator('h2').textContent();
          await p.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
          assert.ok(await barber.evaluate(e=>document.activeElement===e));
        }
        await jump('works');
        const gridJump=p.locator('#works .sticky button').first();
        await gridJump.tap();
        const frame=p.locator('#works-grid button').first();
        await frame.tap();await dialog.waitFor();
        await p.keyboard.press('ArrowRight');
        await p.keyboard.press('Escape');
        await dialog.waitFor({state:'detached'});
        const focus=await frame.evaluate(e=>document.activeElement===e);
        await jump('services');await jump('contacts');await jump('about');
        const lock=await p.evaluate(()=>[document.documentElement.style.overflow,document.querySelector('main').inert]);
        assert.equal(focus,true);
        assert.deepEqual(lock,['',false]);
        assert.deepEqual(errors,[]);
        return {taps,menuCycles:5,profileCycles:4,profile,focus,lock,errors};
      } finally {await c.close();}
    });
    await run('freeze and resume, then repeated 3D disposal',async()=>{
      const c=await context(b);
      try{
        await c.addInitScript(()=>{
          const get=HTMLCanvasElement.prototype.getContext;
          window.__tracked=[];
          window.__life=[];
          for(const name of ['visibilitychange','freeze','resume']) document.addEventListener(name,()=>window.__life.push([name,document.hidden]));
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            const gl=get.call(this,type,...args);
            if(type==='webgl2'&&gl&&!window.__tracked.some(x=>x.gl===gl)){
              const info={gl,made:0,deleted:0};
              const create=gl.createTexture.bind(gl), remove=gl.deleteTexture.bind(gl);
              gl.createTexture=()=>{const t=create();if(t)info.made++;return t;};
              gl.deleteTexture=t=>{if(t)info.deleted++;return remove(t);};
              window.__tracked.push(info);
            }
            return gl;
          };
        });
        const p=await open(c);
        const errors=errorsOf(p);
        await liveCanvas(p);
        const cdp=await c.newCDPSession(p);
        await y(p,155);
        await waitFrames(p,230);
        await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
        await pause(700);
        await cdp.send('Page.setWebLifecycleState',{state:'active'});
        await p.waitForFunction(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))), null, {timeout:5000});
        await y(p,0);
        await liveCanvas(p);
        const stats=async()=>p.evaluate(()=>({
          rendererCanvases:document.querySelectorAll('.scissors-layer canvas').length, lifecycle:window.__life,
          contexts:window.__tracked.map(({gl,made,deleted})=>({made,deleted,lost:gl.isContextLost(),attached:gl.canvas.isConnected,pixels:[gl.drawingBufferWidth,gl.drawingBufferHeight]})),
        }));
        const cycles=[];
        for(let i=0;i<3;i++){
          await p.emulateMedia({reducedMotion:'reduce'});
          await p.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches,null,{timeout:5000});
          await p.locator('.scissors-layer canvas').waitFor({state:'detached',timeout:7500});
          await waitFrames(p,650);
          const drop=await stats();
          assert.equal(drop.contexts.filter(g=>!g.lost&&g.attached).length,0);
          await p.emulateMedia({reducedMotion:'no-preference'});
          await p.waitForFunction(() => !matchMedia('(prefers-reduced-motion: reduce)').matches,null,{timeout:5000});
          await liveCanvas(p);
          const resume=await stats();
          assert.equal(resume.contexts.filter(g=>!g.lost&&g.attached).length,1);
          cycles.push({drop,resume});
        }
        assert.deepEqual(errors,[]);
        return {cycles,errors};
      }finally{await c.close();}
    });
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});