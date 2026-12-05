const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(path.join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const origin='http://127.0.0.1:4425';
const canonical='https://shimerun.github.io/STRAND/';
const local=origin+'/STRAND/';

async function main(){
  const b=await chromium.launch({channel:'chrome',headless:true});
  const results={};
  try {
    for(const [profile,width,height,mobile] of [['mobile',390,844,true],['desktop',1440,900,false]]){
      const context=await b.newContext({viewport:{width,height},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,locale:'uk-UA'});
      await context.route(u=>u.origin!==origin,r=>r.fulfill({status:204}));
      try{
        const page=await context.newPage();
        const requests=[],errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        page.on('response',r=>{if(new URL(r.url()).origin===origin)requests.push([new URL(r.url()).pathname,r.status()]);});
        await page.goto(local+'#about',{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>document.activeElement.id==='about');
        await page.waitForFunction(()=>document.querySelector('.scissors-layer canvas'),null,{timeout:18000});
        const metadata = await page.evaluate(async ()=>{
          const get = (s,attribute)=>document.querySelector(s)?.getAttribute(attribute);
          const json = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
          const og = get('meta[property="og:image"]','content');
          const image = new Image();
          image.src = new URL(og).pathname;
          await image.decode();
          const [robot,sitemap] = await Promise.all(['robots.txt','sitemap.xml'].map(async name=>{
            const r=await fetch(new URL(name,location.href));
            return {status:r.status,text:await r.text()};
          }));
          return {
            title:document.title, lang:document.documentElement.lang, canonical:get('link[rel=canonical]','href'),
            og, ogSize:[image.naturalWidth,image.naturalHeight], ogLocale:get('meta[property="og:locale"]','content'),
            socialCard:get('meta[name="twitter:card"]','content'),
            mainHeading:document.querySelectorAll('h1').length, focus:document.activeElement.id,
            json:{type:json['@type'],addressType:json.address['@type'],hasHours:!!json.openingHoursSpecification?.length,image:json.image},
            robot,sitemap
          };
        });
        assert.equal(metadata.lang,'uk');
        assert.equal(metadata.mainHeading,1);
        assert.equal(metadata.focus,'about');
        assert.equal(metadata.canonical,canonical);
        assert.equal(metadata.ogLocale,'uk_UA');
        assert.equal(metadata.json.type,'HairSalon');
        assert.ok(metadata.json.hasHours);
        assert.deepEqual(metadata.ogSize,[1200,630]);
        assert.equal(metadata.og,metadata.json.image);
        assert.equal(metadata.robot.status,200);
        assert.ok(metadata.robot.text.includes(canonical+'sitemap.xml'));
        assert.equal(metadata.sitemap.status,200);
        assert.ok(metadata.sitemap.text.includes('<loc>'+canonical+'</loc>'));
        assert.ok(requests.some(([url])=>url.includes('three.module-')));
        assert.ok(requests.some(([url])=>url.includes('Scissors3D-')));
        assert.ok(requests.some(([url])=>url.endsWith(mobile?'/scissors-mobile.glb':'/scissors.glb')));
        if (!mobile) assert.ok(requests.some(([url])=>url.includes('lenis-')));
        assert.ok(requests.every(([url,status])=>url.startsWith('/STRAND/')&&status<400));
        assert.deepEqual(errors,[]);
        results[profile]={metadata,requests,errors};
        console.log(profile,requests.length,metadata.json.type,metadata.ogSize);
      } finally{ await context.close(); }
    }
    const bundle = path.join(__dirname,'pages','assets');
    const leaked = fs.readdirSync(bundle).filter(f=>f.endsWith('.js')).flatMap(file=>{
      const source=fs.readFileSync(path.join(bundle,file),'utf8');
      const checks = {fixture:/audit\.invalid|lab\.invalid/.test(source),loopback:/https?:\/\/(?:localhost|127\.0\.0\.1):\d+/.test(source),
        demoSubmit:source.includes('demo submit:'),possibleSecret:/AIza[0-9A-Za-z_-]{34,}|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{30,}/.test(source)};
      return Object.keys(checks).filter(k=>checks[k]).map(k=>({file,k}));
    });
    results.bundle={checked:fs.readdirSync(bundle).filter(file=>file.endsWith('.js')),leaked};
    assert.deepEqual(leaked,[]);
  } finally {
    fs.writeFileSync(path.join(__dirname,'pages-final.json'),JSON.stringify(results,null,2));
    await b.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});