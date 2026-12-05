const assert = require('node:assert/strict');
const {mkdirSync,writeFileSync} = require('node:fs');
const {join} = require('node:path');
const pw = require(join(process.env.LOCALAPPDATA,'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
const [port='4423', label='candidate', model='none']=process.argv.slice(2);
const dir = join(__dirname,'contrast',label);
mkdirSync(dir,{recursive:true});
const origin='http://127.0.0.1:'+port+'/';

async function main() {
  const browser=await pw.chromium.launch({headless:true,channel:'chrome'});
  const rows=[];
  try {
    for(const [width,height] of [[320,568],[320,640],[320,699],[320,700],[320,740],[344,568],[361,640],[375,667],[375,740],[390,640],[390,700],[390,760],[390,767],[390,768],[390,769],[390,844],[414,640],[430,568],[430,720],[440,640],[479,640],[480,640],[568,640],[600,600],[639,720],[640,640],[700,740],[767,767],[568,320],[667,375],[768,1024],[1440,900],[1920,1080]]) {
      const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'uk-UA'});
      try {
        await context.route('**/assets/index-*.js', route=>route.abort('failed'));
        const page=await context.newPage();
        page.setDefaultTimeout(8000);
        await page.goto(origin);
        await page.locator('#top h1').waitFor();
        await page.evaluate(()=>document.fonts.ready.then(()=>true));
        if(model==='dark') await page.addStyleTag({content:'@media (max-width: 479px) and (max-height: 767px) and (orientation: portrait) { [data-hero-content] > .bg-gradient-to-b { background-image: linear-gradient(to bottom, #0a0a0acc, #0a0a0a8c, #0a0a0a); } }'});
        const selectors=['#top h1','#top [data-hero-band=bottom]'];
        const text=await page.evaluate(selectors=>selectors.map(selector=>{
          const element=document.querySelector(selector);
          const box=element.getBoundingClientRect(), color=getComputedStyle(element).color;
          const style=getComputedStyle(element);
          return {selector, box:{left:box.left,right:box.right,top:box.top,bottom:box.bottom},color,
            minimum:parseFloat(style.fontSize)>=24 || (parseFloat(style.fontSize)>=18.5&&parseInt(style.fontWeight,10)>=700)?3:4.5};
        }),selectors);
        const first=await page.screenshot({type:'png',scale:'css'});
        await page.addStyleTag({content:selectors.join(',')+' { visibility:hidden!important; }'});
        const second=await page.screenshot({type:'png',scale:'css'});
        const measure=await browser.newPage({viewport:{width,height}});
        const contrasts=await measure.evaluate(async ({pictures,width,height,text})=>{
          const pixels=async data=>{
            const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob());
            const canvas=new OffscreenCanvas(width,height);
            const drawing=canvas.getContext('2d');
            drawing.drawImage(bitmap,0,0);
            return drawing.getImageData(0,0,width,height).data;
          };
          const [foreground,background]=await Promise.all(pictures.map(pixels));
          const luminance=(rgb)=>{
            const values=rgb.map(value=>{const s=value/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4});
            return values[0]*.2126+values[1]*.7152+values[2]*.0722;
          };
          const ratio=(a,b)=>{
            const [hi,low]=[luminance(a),luminance(b)].sort((x,y)=>y-x);
            return (hi+.05)/(low+.05);
          };
          return text.map(({selector,box,color,minimum})=>{
            const [,r,g,b,a]=color.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);
            const ink=[+r,+g,+b], opacity=a===undefined?1:+a;
            const samples=[];
            for(let y=Math.max(0,Math.ceil(box.top));y<Math.min(height,Math.floor(box.bottom));y++){
              for(let x=Math.max(0,Math.ceil(box.left));x<Math.min(width,Math.floor(box.right));x++){
                const at=4*(y*width+x);
                const bg=Array.from(background.slice(at,at+3));
                const fg=Array.from(foreground.slice(at,at+3));
                const fill=ink.map((c,i)=>c*opacity+bg[i]*(1-opacity));
                if(fg.every((v,i)=>Math.abs(v-fill[i])<7)&&fg.some((v,i)=>Math.abs(v-bg[i])>12))samples.push(ratio(fill,bg));
              }
            }
            samples.sort((x,y)=>x-y);
            return {selector,minimum,count:samples.length,worst:samples[0],p05:samples[Math.floor(samples.length*.05)],
              below:samples.filter(x=>x<minimum).length,rgb:color};
          });
        },{pictures:[first.toString('base64'),second.toString('base64')],width,height,text});
        await measure.close();
        const name=width+'x'+height;
        rows.push({name,contrasts});
        if (name === '320x568' || name === '390x844' || name === '1440x900') writeFileSync(join(dir,name+'.png'),first);
      } finally { await context.close(); }
    }
  } finally {
    writeFileSync(join(dir,'results.json'),JSON.stringify(rows,null,2));
    await browser.close();
  }
  assert.ok(rows.every(row=>row.contrasts.every(sample=>sample.count>30)));
  console.log(label,JSON.stringify(rows.map(r=>[r.name,r.contrasts.map(x=>[x.worst?.toFixed(2),x.minimum,x.below])])));
}
main().catch(error=>{console.error(error);process.exitCode=1;});