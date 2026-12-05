const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {chromium,webkit,firefox}=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const port=process.argv[2]??'4423';
const pageUrl='http://127.0.0.1:'+port+'/';
const out=join(__dirname,'targeted-'+port);
fs.mkdirSync(out,{recursive:true});
const result={};
const screenshot=async (p,name)=>p.screenshot({path:join(out,name+'.jpg'),type:'jpeg',quality:76,scale:'css'});
async function scroll(p,y,settle=500) {
  await p.evaluate(value=>scrollTo({top:value,behavior:'instant'}),y);
  await p.waitForTimeout(settle);
}
(async()=>{
  for(const [name,engine] of [['chrome',chromium],['webkit',webkit],['firefox',firefox]]){
    const browser=await engine.launch({headless:true,...(name==='chrome'?{channel:'chrome'}:{})});
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:name!=='firefox',deviceScaleFactor:2,locale:'uk-UA',timezoneId:'Europe/Kyiv'});
    await context.route(u=>['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1',r=>r.fulfill({status:204}));
    try {
      const p=await context.newPage();
      const found={errors:[]};
      result[name]=found;
      p.on('pageerror',e=>found.errors.push(e.message));
      await p.goto(pageUrl+'#about');
      await p.waitForFunction(() => {
        if (document.activeElement.id !== 'about') return false;
        const words = [...document.querySelectorAll('#about h2 [aria-hidden=true] > span > span')];
        return words.length > 0 && words.every(word => {
          const t = getComputedStyle(word).transform;
          return t === 'none' || Math.abs(new DOMMatrixReadOnly(t).m42) < 1;
        });
      }, null, { timeout: 9000 });
      found.about=await p.locator('#about h2').evaluate(el=>({
        text:el.firstElementChild.textContent,sectionFocus:document.activeElement.id,
        wordOffsets:[...el.querySelectorAll('[aria-hidden=true] > span > span')].map(node=>{
          const t=getComputedStyle(node).transform;
          return t==='none'?0:new DOMMatrixReadOnly(t).m42;
        }),
      }));
      await screenshot(p,name+'-about-direct');
      try {
        assert.equal(found.about.sectionFocus,'about');
        assert.ok(found.about.wordOffsets.length>0 && found.about.wordOffsets.every(n=>Math.abs(n)<1),'title at rest after deep link');
      } catch(e) {found.about.error=e.message;}
      await p.setViewportSize({width:568,height:320});
      await p.waitForTimeout(500);
      const geom=await p.evaluate(()=>{
        const gallery=document.querySelector('#works .sticky').parentElement;
        const footer=document.querySelector('footer').firstElementChild;
        return {
          gallery:[gallery.getBoundingClientRect().top+scrollY,gallery.offsetHeight-gallery.firstElementChild.offsetHeight],
          footer:[footer.getBoundingClientRect().top+scrollY,footer.offsetHeight-footer.firstElementChild.offsetHeight,footer.firstElementChild.offsetHeight],
        };
      });
      const g=[];
      for (const progress of [0,.2,.5,.7,1]) {
        await scroll(p,geom.gallery[0]+progress*geom.gallery[1],450);
        g.push(await p.evaluate(pct=>{
          const gallery=document.querySelector('#works .sticky');
          const band=gallery.children[0],titles=band.querySelector('h2');
          const {top,bottom,left}=gallery.children[1].getBoundingClientRect();
          const {bottom:titleBottom}=titles.getBoundingClientRect();
          const counter=gallery.children[2].firstElementChild.lastElementChild.getBoundingClientRect();
          return {pct,titleBottom,top,bottom,left,counterRight:counter.right};
        },progress));
        await screenshot(p,name+'-corridor-'+Math.round(progress*100));
      }
      found.gallery=g;
      try {
        assert.ok(g.every(v=>v.titleBottom <= v.top + 1 && v.counterRight <= v.left + 1));
      } catch(e) {found.galleryOverlap=e.message;}
      const f=[];
      for(const progress of [.5,.6,.8,1,1.45,1.65,1.9,2.4]) {
        await scroll(p,geom.footer[0]+progress*geom.footer[1],390);
        f.push(await p.evaluate(pct=>{
          const track=document.querySelector('footer').firstElementChild,stage=track.firstElementChild;
          const cta=stage.querySelector('[data-own-cta]').closest('a,button');
          const close=stage.firstElementChild.lastElementChild;
          const sticky=document.querySelector('.fixed.bottom-0 a[href*="easyweek"]');
          const visible=e=>{
            if(!e||e.closest('[inert],[aria-hidden=true]')||getComputedStyle(e).visibility!=='visible')return false;
            const r=e.getBoundingClientRect();
            return r.top>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
          };
          const r=cta.getBoundingClientRect();
          return {pct,y:Math.round(scrollY),stageTop:Math.round(stage.getBoundingClientRect().top),opacity:close.style.opacity,cta:visible(cta),sticky:visible(sticky),ctaTop:Math.round(r.top),ctaBottom:Math.round(r.bottom)};
        },progress));
        if ([.6,.8,1.45,1.65,2.4].includes(progress)) await screenshot(p,name+'-footer-'+Math.round(progress*100));
      }
      found.footer={geometry:geom.footer,samples:f};
      try {
        assert.ok(f.slice(0,4).every(v=>Math.abs(v.stageTop)<2));
        assert.ok(f.every(v=>v.sticky||v.cta));
        assert.ok(f.slice(4).some(v=>v.cta));
      } catch(e) {found.footer.error=e.message;}
      assert.deepEqual(found.errors,[]);
      console.log(name,JSON.stringify(found).slice(0,4100));
    } finally {await browser.close();fs.writeFileSync(join(out,'checks.json'),JSON.stringify(result,null,2));}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});