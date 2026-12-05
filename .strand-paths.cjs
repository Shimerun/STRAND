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
try{for(const scenario of ['reduce','no-webgl','detail-failure','scroll']){
const page=await browser.newPage({viewport:{width:1152,height:720},reducedMotion:scenario==='reduce'?'reduce':'no-preference'});
const errors=[],models=[],release=gate(),requested=gate();page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(scenario=>{
for(const [key,value] of Object.entries({hardwareConcurrency:8,deviceMemory:8,connection:{saveData:false,effectiveType:'4g'}}))Object.defineProperty(navigator,key,{value});
if(scenario==='no-webgl')sessionStorage.setItem('strand-3d','off');
window.__THREE_DEVTOOLS__=new EventTarget();window.scenes=[];window.__THREE_DEVTOOLS__.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)});
window.shape=()=>{const mesh=scenes.find(s=>s.environment&&s.getObjectByName('Half_Upper'))?.getObjectByName('Upper_Body');if(!mesh)return null;return {id:mesh.uuid,clip:mesh.material.clippingPlanes?.length,rotation:mesh.parent.quaternion.toArray()};};
},scenario);
await page.route('**/*',async r=>{const url=new URL(r.request().url());if(url.origin!==origin)return r.abort();if(url.pathname.endsWith('.glb'))models.push(url.pathname);
if(url.pathname.endsWith('/scissors.glb')){requested.resolve();await release.promise;if(scenario==='detail-failure')return r.abort();}
const f='dist'+(url.pathname==='/'?'/index.html':url.pathname);return r.fulfill(fs.existsSync(f)?{contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}:{status:404,body:''}).catch(()=>{});
});
await page.goto(origin,{waitUntil:'domcontentloaded'});const poster=page.locator('span[style*="poster.webp"]').first();await poster.waitFor();
if(scenario==='reduce'||scenario==='no-webgl'){await page.waitForTimeout(1000);assert.equal(models.length,0);assert.equal(await page.locator('.scissors-layer canvas').count(),0);}
else{await Promise.race([requested.promise,new Promise((_,j)=>setTimeout(()=>j(Error('detail never requested')),45000))]);await poster.waitFor({state:'detached'});const id=await page.evaluate(()=>shape().id);await page.evaluate(()=>window.scrollTo(0,350));await page.waitForTimeout(900);
const before=await page.evaluate(()=>shape());release.resolve();
if(scenario==='scroll')await page.waitForFunction(id=>window.shape()?.id!==id,id);
else await page.waitForTimeout(500);
const after=await page.evaluate(()=>shape());assert.equal(after.clip,2);if(scenario==='detail-failure')assert.equal(id,after.id);else {assert.notEqual(id,after.id);assert.ok(Math.abs(before.rotation[2]-after.rotation[2])<0.01);}
}
assert.deepEqual(errors,[]);console.log(scenario,'passed',models);await page.close();
}
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1})
