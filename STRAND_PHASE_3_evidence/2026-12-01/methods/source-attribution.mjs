import { build } from 'file:///D:/Projects/STRAND/node_modules/vite/dist/node/index.js';
import { TraceMap, originalPositionFor } from 'file:///D:/Projects/STRAND/node_modules/@jridgewell/trace-mapping/dist/trace-mapping.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
const at=fileURLToPath(new URL('.',import.meta.url));
const source=process.argv[2];
const roots={baseline:join(at,'profile'),candidate:source};
const all={};
process.env.VITE_SITE_URL='https://audit.invalid';
delete process.env.VITE_BOOKING_ENDPOINT;
const baseline = process.argv[3];
if(baseline)roots.baseline=baseline;
for(const [stage,root] of Object.entries(roots)){
 const baselineData=[];
 const items=[];
 const plugin={name:'phase3-sourcemap-attribution',generateBundle(_opts,bundle){
   for(const [file,chunk] of Object.entries(bundle)){
     if(chunk.type!=='chunk'||!chunk.map)continue;
     items.push([posix.basename(file),new TraceMap(chunk.map)]);
   }
 }};
 await build({root,plugins:[plugin],build:{write:false,sourcemap:true},logLevel:'silent'});
 const map=Object.fromEntries(items);
 let rows=[],missing=[];
 for(let i=1;i<=5;i++){
  const j=JSON.parse(readFileSync(join(at,'paired-'+stage+'-'+i+'-lh1.json'),'utf8'));
  for(const source of j.audits['forced-reflow-insight']?.details?.items?.at(-1)?.items??[]){
   const site=source.source;
   if(site.type!=='source-location')continue;
   const url=new URL(site.url);
   const name=posix.basename(url.pathname);
   if(!map[name]) {missing.push(name);continue;}
   const p=originalPositionFor(map[name],{line:site.line,column:site.column});
   rows.push({sample:i,ms:source.reflowTime,file:name,location:[site.line,site.column],position:p});
  }
 }
 rows=rows.sort((a,b)=>b.ms-a.ms);
 all[stage]={attributions:rows,missing:[...new Set(missing)]};
 console.log(stage,JSON.stringify({top:rows.slice(0,8),missing:all[stage].missing}));
}
writeFileSync(join(at,'sourcemapped-reflows.json'),JSON.stringify(all,null,2));