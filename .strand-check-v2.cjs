const pw=require('C:/Users/illya/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright');
const sharp=require('C:/Users/illya/AppData/Local/npm-cache/_npx/a6797f7ff67bb1f2/node_modules/sharp');
const fs=require('fs'),http=require('http'),assert=require('assert/strict'),path=require('path'),out='.strand-qa';
fs.mkdirSync(out,{recursive:true});
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.woff2':'font/woff2','.webp':'image/webp','.glb':'model/gltf-binary','.mp4':'video/mp4','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const file='dist'+(u==='/'?'/index.html':u);if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)});
function gate(){let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}}
async function diff(a,b){const A=await sharp(a).removeAlpha().raw().toBuffer(),B=await sharp(b).removeAlpha().raw().toBuffer();let n=0,union=0,overlap=0,delta=0;for(let k=0;k<A.length;k+=3){const p=Math.max(...A.subarray(k,k+3))>10,q=Math.max(...B.subarray(k,k+3))>10;if(!p&&!q)continue;union++;if(p&&q)overlap++;for(let c=0;c<3;c++)delta+=Math.abs(A[k+c]-B[k+c]);}return {pixels:union,iou:+(overlap/union).toFixed(4),meanRGB:+(delta/(union*3)).toFixed(2)}}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await pw.chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{for(const [name,width,height,mobile] of [['desktop',1152,720,false],['mobile',390,844,true]]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
 const page=await ctx.newPage(),preview=gate(),detail=gate(),reqPreview=gate(),reqDetail=gate(),errors=[];
 await page.addInitScript(()=>{for(const [k,v] of Object.entries({hardwareConcurrency:8,deviceMemory:8,connection:{saveData:false,effectiveType:'4g'}}))Object.defineProperty(navigator,k,{value:v,configurable:true});
 window.__THREE_DEVTOOLS__=new EventTarget();window.scenes=[];window.__THREE_DEVTOOLS__.addEventListener('observe',e=>{if(e.detail.isScene)window.scenes.push(e.detail)});
 window.findModel=()=>window.scenes.find(s=>s.environment&&s.getObjectByName('Half_Upper'))?.getObjectByName('Upper_Body');
 });
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('resource'))console.log(name,m.text().slice(0,300))});
 await page.route('**/*',async r=>{const url=new URL(r.request().url());if(url.origin!==origin)return r.abort();if(url.pathname.endsWith('scissors-preview.glb')||mobile&&url.pathname.endsWith('scissors-mobile.glb')){console.log(name,'preview requested');reqPreview.resolve();await preview.promise} else if(/\/scissors(?:-mobile)?\.glb$/.test(url.pathname)){console.log(name,url.pathname);reqDetail.resolve(url.pathname);await detail.promise}const file='dist'+(url.pathname==='/'?'/index.html':url.pathname); await r.fulfill(fs.existsSync(file)?{contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)}:{status:404,body:''}).catch(()=>{})});
 await page.goto(origin,{waitUntil:'domcontentloaded'});
 await page.locator('span[style*="poster.webp"]').first().waitFor();
 await page.addStyleTag({content:'html,body,#root {background:#000!important} #root > :not(.scissors-layer){opacity:0!important} #root:before,#root:after,body:before,body:after{display:none!important}'});
 await Promise.race([reqPreview.promise,new Promise((_,j)=>setTimeout(()=>j(Error('no preview req')),25000))]);
 await page.waitForTimeout(10000);
 const capture=async step=>{const file=out+'/'+name+'-'+step+'.png';await page.screenshot({path:file});return file};
 const still=await capture('poster');preview.resolve();
 if(mobile){await page.locator('span[style*="poster.webp"]').first().waitFor({state:'detached'});const full=await capture('full');console.log(name,'poster vs full',await diff(still,full),errors);assert.deepEqual(errors,[]);await ctx.close();continue}const url=await Promise.race([reqDetail.promise,new Promise((_,j)=>setTimeout(()=>j(Error('no detail request')),45000))]);assert.equal(url,mobile?'/models/scissors-mobile.glb':'/models/scissors.glb');
 await page.locator('span[style*="poster.webp"]').first().waitFor({state:'detached'});
 const id=await page.evaluate(()=>findModel()?.uuid);assert.ok(id);
 const lite=await capture('lite');detail.resolve();await page.waitForFunction(id=>window.findModel()&&findModel().uuid!==id,id);
 await page.waitForTimeout(250);const full=await capture('full');
 console.log(name,'poster vs full',await diff(still,full),'lite vs full',await diff(lite,full),'errors',errors);assert.deepEqual(errors,[]);
 await ctx.close();
}}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1})
