const base='C:/Users/illya/AppData/Local/npm-cache/_npx/a6797f7ff67bb1f2/node_modules/',{NodeIO}=require(base+'@gltf-transform/core'),{ALL_EXTENSIONS}=require(base+'@gltf-transform/extensions'),F=require(base+'@gltf-transform/functions'),{MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier:S}=require(base+'meshoptimizer'),sharp=require(base+'sharp');
(async()=>{await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,S.ready]);const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
for(const mobile of [false,true]){const stem='public/models/scissors',doc=await io.read(stem+(mobile?'-mobile':'')+'.glb');
await doc.transform(F.dequantize());
for(const node of doc.getRoot().listNodes()){const p=node.getMesh()?.listPrimitives()[0];if(!p)continue;
const pos=p.getAttribute('POSITION'),norm=p.getAttribute('NORMAL'),uv=p.getAttribute('TEXCOORD_0'),stride=uv?5:3,att=new Float32Array(pos.getCount()*stride);
for(let i=0;i<pos.getCount();i++){att.set(norm.getElement(i,[]),i*stride);if(uv)att.set(uv.getElement(i,[]),i*stride+3)}
const ids=p.getIndices(),weights=uv?[1,1,1,1,1]:[1,1,1];const [indices]=S.simplifyWithAttributes(new Uint32Array(ids.getArray()),pos.getArray(),3,att,stride,weights,null,0,mobile?0.003:0.002);
ids.setArray(new Uint32Array(indices));F.compactPrimitive(p);}
for(const t of doc.getRoot().listTextures()){const width=mobile?256:512;t.setImage(await sharp(t.getImage()).resize({width,withoutEnlargement:true}).webp({quality:92,effort:6}).toBuffer());}
await doc.transform(F.meshopt({encoder:MeshoptEncoder,level:'medium',quantizeNormal:14,quantizeTexcoord:14}),F.prune());await io.write(stem+(mobile?'-mobile':'')+'-preview.glb',doc);}
})().catch(e=>{console.error(e);process.exit(1)})
