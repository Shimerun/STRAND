const fs=require('fs'),pw=require('C:/Users/illya/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'),sharp=require('C:/Users/illya/AppData/Local/npm-cache/_npx/a6797f7ff67bb1f2/node_modules/sharp');
(async()=>{const browser=await pw.chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{const page=await browser.newPage();
let studio=fs.readFileSync('src/components/scissors/Studio.jsx','utf8');studio=studio.slice(studio.indexOf('const ROOM'),studio.indexOf('const LINK_POLL'));
await page.route('http://bake.test/**',r=>{const p=new URL(r.request().url()).pathname; if(p==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>'});r.fulfill({contentType:p.endsWith('.js')?'text/javascript':'application/octet-stream',body:fs.readFileSync((p.startsWith('/models/')?'public':'.')+p)})});
await page.goto('http://bake.test/');
for (const mobile of [false,true]) { const result=await page.evaluate(async ({studio,mobile})=>{
 const T=await import('three'),{BackSide,BoxGeometry,Color,DoubleSide,Mesh,MeshBasicMaterial,PlaneGeometry,PMREMGenerator,Scene}=T;
 const env=eval(studio+'\n;({buildStudio,ROOM,KEY_LIGHT})');
 const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js'),{MeshoptDecoder}=await import('/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js');
 const {scene:root,animations:[clip]}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(mobile?'/models/scissors-mobile.glb':'/models/scissors.glb');
 const tracks=clip.tracks.map(t=>[t.name,Array.from(t.values).slice(0,32)]);
 const box=new T.Box3().setFromObject(root),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const scene=new Scene();scene.environment=new PMREMGenerator(renderer).fromScene(env.buildStudio(),env.ROOM.blur).texture;
 const light=new T.DirectionalLight(0xffffff,env.KEY_LIGHT.intensity);light.position.set(...env.KEY_LIGHT.position);scene.add(light);
 const group=new T.Group(),oriented=new T.Group();scene.add(group);group.add(oriented);oriented.add(root);oriented.rotation.z=-Math.PI/2;oriented.scale.setScalar(4/size.x);root.position.copy(center).negate();
 const vh=20*Math.tan(35*Math.PI/360);const aspect=mobile?390/844:1.6;group.position.set(mobile?0:0.22*aspect*vh,mobile?-0.04*vh:0,0);group.scale.setScalar(mobile?0.62:1);group.rotation.set(0,Math.PI/10,145*Math.PI/180);
 const camera=new T.PerspectiveCamera(35,aspect,0.1,50);camera.position.z=10;group.updateWorldMatrix(true,true);
 camera.updateMatrixWorld();const undo=new T.Matrix4().copy(group.matrixWorld).invert(),w=400,h=1040,px=250;const rh=Math.ceil(vh*px/group.scale.x),rw=Math.ceil(rh*aspect);renderer.setSize(rw,rh,false);const canvas=document.createElement('canvas');canvas.width=rw;canvas.height=rh;const ctx=canvas.getContext('2d',{willReadFrequently:true});const flat=document.createElement('canvas');flat.width=w;flat.height=h;const fc=flat.getContext('2d');const out={},upper=root.getObjectByName('Half_Upper'),lower=root.getObjectByName('Half_Lower');
 for(const [name,obj] of [['upper',upper],['lower',lower]]){upper.visible=lower.visible=false;obj.visible=true;renderer.render(scene,camera);ctx.clearRect(0,0,rw,rh);ctx.drawImage(renderer.domElement,0,0);const src=ctx.getImageData(0,0,rw,rh).data,dst=fc.createImageData(w,h),pt=new T.Vector3();for(let y=0;y<h;y++)for(let x=0;x<w;x++){pt.set((x+.5-w/2)/px,(h/2-y-.5)/px,(name==='upper'?11:-8)/px).applyMatrix4(group.matrixWorld).project(camera);const sx=Math.floor((pt.x+1)*rw/2),sy=Math.floor((1-pt.y)*rh/2);if(sx<0||sx>=rw||sy<0||sy>=rh)continue;const i=(sy*rw+sx)*4;dst.data.set(src.subarray(i,i+4),(y*w+x)*4);}fc.putImageData(dst,0,0);out[name]=flat.toDataURL('image/png').split(',')[1];}
 return {out,tracks,pivot:new T.Vector3().applyMatrix4(root.matrixWorld).applyMatrix4(undo).toArray(),w,h,px};
},{studio,mobile});
const {out,...meta}=result;console.log(JSON.stringify(meta));
for(const [name,data] of Object.entries(out)){const src=Buffer.from(data,'base64'),{data:rgba,info}=await sharp(src).raw().toBuffer({resolveWithObject:true});let x0=info.width,y0=info.height,x1=0,y1=0;for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(rgba[(y*info.width+x)*4+3]){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}const rect=name==='upper'?{left:180,top:16,width:184,height:1010}:{left:36,top:16,width:240,height:885};console.log(mobile,name,rect);await sharp(src).extract(rect).webp({quality:94,alphaQuality:100,effort:6}).toFile('public/models/scissors-'+(mobile?'mobile-':'')+name+'.webp');}
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)})
