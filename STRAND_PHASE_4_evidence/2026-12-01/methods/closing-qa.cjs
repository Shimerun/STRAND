const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {chromium,webkit,firefox}=require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const origin='http://127.0.0.1:4423/';
const dir=join(__dirname,'closing-qa');
fs.mkdirSync(dir,{recursive:true});

async function main(){
  const outputs={};
  for(const [name,engine] of Object.entries({chromium,webkit,firefox})){
    const browser=await engine.launch({headless:true,...(name==='chromium'?{channel:'chrome'}:{})});
    const errors=[];
    try{
      const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:name!=='firefox',deviceScaleFactor:2,timezoneId:'Europe/Kyiv',locale:'uk-UA'});
      await c.route(u=>u.protocol==='https:',r=>r.fulfill({status:204}));
      const page=await c.newPage(); page.setDefaultTimeout(8000);
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(origin);
      const skip=page.getByRole('button',{name:/пропустити анімацію/iu});
      await skip.waitFor({state:'visible'});
      await skip.tap();
      await page.waitForFunction(()=>document.activeElement.id==='about');
      await page.waitForFunction(()=>{
        const title=document.querySelector('#about h2');
        const words=[...title.querySelectorAll('[aria-hidden=true] > span > span')];
        return words.length && words.every(w=>{
          const css=getComputedStyle(w).transform;
          return css==='none'||Math.abs(new DOMMatrixReadOnly(css).m42)<1;
        });
      });
      const landmarks=await page.evaluate(()=>{
        return [...document.querySelectorAll('header,nav,main,footer,section[aria-label]')].map(x=>[x.tagName,x.id,x.getAttribute('aria-label')]);
      });
      assert.equal(landmarks.filter(x=>x[0]==='MAIN').length,1);
      const menu=page.getByRole('button',{name:'Меню',exact:true});
      await menu.tap();
      await page.locator('#mobile-menu').waitFor();
      await page.waitForFunction(() => {
        const links = [...document.querySelectorAll('#mobile-menu nav li')];
        return links.length > 0 && links.every(item => Number(getComputedStyle(item).opacity) > 0.99);
      });
      if(name==='chromium') await page.screenshot({path:join(dir,'menu.jpg'),type:'jpeg',quality:83,scale:'css'});
      await page.keyboard.press('Escape');
      await page.locator('#mobile-menu').waitFor({state:'detached'});
      const menuFocus=await menu.evaluate(node=>document.activeElement===node);
      assert.equal(menuFocus,true);
      await page.goto(origin+'?qa=expanded#works');
      await page.waitForFunction(()=>document.activeElement.id==='works');
      const grid=page.getByRole('button',{name:/до сітки/iu});
      await grid.tap();
      const list=page.locator('#works-grid');
      await list.locator('button').first().waitFor();
      const gridCount=await list.locator('button').count();
      const gridFocus=await list.evaluate(el=>el.contains(document.activeElement));
      assert.ok(gridCount>0 && gridFocus);
      if(name==='chromium'){
        await page.locator('#works-grid img').first().evaluate(img=>img.decode().catch(()=>{}));
        await page.waitForTimeout(550);
        await page.screenshot({path:join(dir,'expanded.jpg'),type:'jpeg',quality:83,scale:'css'});
      }
      if(name==='chromium'){
        for (const [id,selector] of [['contacts','#contacts a[href^=tel]'],['reviews','#reviews blockquote']]) {
          await page.goto(origin+'?qa='+id+'#'+id);
          await page.waitForFunction(id=>document.activeElement.id===id,id);
          await page.waitForFunction(selector=>{
            const target=document.querySelector(selector);
            if(!target)return false;
            for(let node=target;node&&node.tagName!=='SECTION';node=node.parentElement){
              const style=getComputedStyle(node);
              if(Number(style.opacity)<0.99 || (style.filter!=='none'&&style.filter!=='blur(0px)'))return false;
            }
            return true;
          },selector,{timeout:7000});
          await page.screenshot({path:join(dir,id+'.jpg'),type:'jpeg',quality:84,scale:'css'});
        }
      }
      await c.close();

      const quiet=await browser.newContext({reducedMotion:'reduce',timezoneId:'Europe/Kyiv',locale:'uk-UA'});
      await quiet.route(u=>u.protocol==='https:',r=>r.fulfill({status:204}));
      const clean=await quiet.newPage();
      clean.on('pageerror',error=>errors.push(error.message));
      await clean.clock.install({time:new Date('2026-12-01T07:59:10Z')});
      await clean.goto(origin);
      await clean.locator('#contacts').waitFor({state:'attached'});
      const badge=clean.locator('#top [data-hero-band=top] > span');
      await clean.clock.runFor(1000);
      const before=await badge.textContent();
      await clean.clock.fastForward(61_000);
      await clean.clock.runFor(250);
      const after=await badge.textContent();
      assert.match(before,/зачинено.*10:00/iu);
      assert.match(after,/відчинено.*21:00/iu);
      await quiet.close();
      assert.deepEqual(errors,[]);
      outputs[name]={landmarks,menuFocus,gridCount,gridFocus,hours:[before,after],errors};
      console.log(name,gridCount,menuFocus,before,'→',after);
    } finally { await browser.close(); }
  }
  fs.writeFileSync(join(dir,'results.json'),JSON.stringify(outputs,null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});