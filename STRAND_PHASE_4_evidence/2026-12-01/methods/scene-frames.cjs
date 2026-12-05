const assert = require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {chromium}=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const dir=join(__dirname,'scene-frames');
fs.mkdirSync(dir,{recursive:true});
const sizes=[[320,568],[1000,501],[1440,900]];
const origin='http://127.0.0.1:4423/';
const galleryPhases = [['hero',.32],['hero',.62],['hero',.91],['about',1],['work',.5],['footer',.7],['footer',1.8]];

async function main(){
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  const samples={};
  try{
    for(const [width,height] of sizes){
      const mode=width+'x'+height;
      const mobile=width<1024;
      const context=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,locale:'uk-UA'});
      await context.route(u=>u.protocol==='https:',r=>r.fulfill({status:204}));
      try {
        const page=await context.newPage();
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        await page.goto(origin,{waitUntil:'domcontentloaded'});
        await page.locator('#contacts').waitFor({state:'attached'});
        await page.evaluate(()=>document.fonts.ready);
        await page.waitForFunction(()=>document.querySelector('.scissors-layer canvas')?.closest('.scissors-layer').style.opacity==='1',null,{timeout:14000});
        const geometry=await page.evaluate(()=>{
          const [hero, about,work,footer]=['#top','#about','#works .sticky','footer'].map(s=>document.querySelector(s));
          const top=el=>el.getBoundingClientRect().top+scrollY;
          const pin = el=>el.parentElement.offsetHeight-el.offsetHeight;
          return {hero:[top(hero),hero.offsetHeight-hero.querySelector('[data-hero-frame]').offsetHeight],
            about:[Number(about.parentElement.dataset.restTop??top(about)),1],
            work:[top(work.parentElement),pin(work)],footer:[top(footer.firstElementChild),pin(footer.firstElementChild.firstElementChild)]};
        });
        const shots=[];
        const schedule=mode==='1000x501'?[['hero',0]]:galleryPhases;
        for(const [scene,part] of schedule){
          const range=geometry[scene];
          assert.ok(range.every(Number.isFinite));
          await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),range[0]+part*range[1]);
          if (scene==='about') {
            await page.waitForFunction(()=>{
              const words=[...document.querySelectorAll('#about h2 [aria-hidden=true] > span > span')];
              return words.every(e=>{
                const transform=getComputedStyle(e).transform;
                return transform==='none'||Math.abs(new DOMMatrixReadOnly(transform).m42)<1;
              });
            },null,{timeout:4000});
          } else await page.waitForTimeout(scene==='hero' && part===0?1600:320);
          const report=await page.evaluate(()=>{
            const counts=[...document.querySelectorAll('.scissors-layer')].map(e=>[
              e.querySelector('canvas')?'webgl':'svg',e.style.opacity,getComputedStyle(e).visibility]);
            const heading=document.querySelector('h1');
            const s=getComputedStyle(heading);
            return {y:Math.round(scrollY),visibleHeading:s.visibility==='visible',countHeading:document.querySelectorAll('h1').length,
              rig:counts, h1Text:heading.textContent, matchesWidth:document.documentElement.scrollWidth===innerWidth};
          });
          const file=mode+'-'+scene+'-'+part+'.jpg';
          await page.screenshot({path:join(dir,file),type:'jpeg',quality:83,scale:'css'});
          shots.push({file,...report});
          assert.equal(report.countHeading,1);
          assert.ok(report.matchesWidth);
        }
        if(mode==='1000x501'){
          await page.addStyleTag({content:'.scissors-layer{visibility:hidden!important}'});
          await page.screenshot({path:join(dir,mode+'-hero-0-overlay-hidden.jpg'),type:'jpeg',quality:83,scale:'css'});
        }
        samples[mode]={geometry,shots,errors};
        assert.deepEqual(errors,[]);
      } finally{await context.close();}
    }
    const page=await browser.newPage({viewport:{width:1160,height:820},deviceScaleFactor:1});
    const groups = [
      {label:'Mobile · hero to final scene',cols:7,data:samples['320x568'].shots.map(x=>[x.file,join(dir,x.file)])},
      {label:'Mobile · customer journey',cols:7,data:['services','team','profile','works','lightbox','reviews','booking'].map(s=>[s+'.jpg',join(__dirname,'evidence','after','chrome',s+'.jpg')])},
      {label:'Desktop · hero to final scene',cols:3,data:samples['1440x900'].shots.filter((x,i)=>[1,4,6].includes(i)).map(x=>[x.file,join(dir,x.file)])},
    ];
    for(const [i,group] of groups.entries()){
      const cards = group.data.map(([label,file])=>'<figure><figcaption>'+label.replace('.jpg','')+'</figcaption><img src="data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64')+'"></figure>').join('');
      await page.setContent('<body style="background:#141414;color:#eee;font:14px system-ui;margin:12px"><h2>'+group.label+'</h2><div style="display:grid;gap:8px;grid-template-columns:repeat('+group.cols+',minmax(0,1fr))">'+cards+'</div><style>figure{margin:0}figcaption{min-height:20px}img{display:block;width:100%;height:auto}</style></body>');
      await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      await page.screenshot({path:join(dir,'preview-'+i+'.jpg'),type:'jpeg',quality:85,clip:await page.locator('body').boundingBox()});
    }
    await page.close();
    fs.writeFileSync(join(dir,'geometry.json'),JSON.stringify(samples,null,2));
    console.log(JSON.stringify(Object.entries(samples).map(([k,v])=>[k,v.shots.length,v.geometry])));
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});