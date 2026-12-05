const fs=require('node:fs'), path=require('node:path');
const stage=__dirname;
const read=f=>JSON.parse(fs.readFileSync(path.join(stage,f),'utf8'));
const numbers=[1,2,3,4,5];
const variants=['baseline','candidate'];
const percentile=(values,p)=>{
 const v=values.slice().sort((a,b)=>a-b), index=(v.length-1)*p, base=Math.floor(index);
 return v[base]+(v[Math.ceil(index)]-v[base])*(index-base);
};
const summary=values=>({median:percentile(values,.5),min:Math.min(...values),max:Math.max(...values),iqr:percentile(values,.75)-percentile(values,.25)});
const lhrMetrics={
 performance:j=>j.categories.performance.score*100,
 accessibility:j=>j.categories.accessibility.score*100,
 seo:j=>j.categories.seo.score*100,
 lcp:j=>j.audits['largest-contentful-paint'].numericValue,
 fcp:j=>j.audits['first-contentful-paint'].numericValue,
 tbt:j=>j.audits['total-blocking-time'].numericValue,
 cls:j=>j.audits['cumulative-layout-shift'].numericValue,
 bytes:j=>j.audits['total-byte-weight'].numericValue,
 ttfb:j=>j.audits['server-response-time'].numericValue,
 reflow:j=>j.audits['forced-reflow-insight']?.details?.items?.[0]?.items?.[0]?.reflowTime??0,
 parse:j=>j.audits['mainthread-work-breakdown'].details.items.find(x=>x.group==='scriptParseCompile')?.duration??0,
 evaluate:j=>j.audits['mainthread-work-breakdown'].details.items.find(x=>x.group==='scriptEvaluation')?.duration??0,
 interactive:j=>j.audits.metrics.details.items[0].interactive,
};
const lighthouse=(file)=>{
 const j=read(file);
 return Object.fromEntries(Object.entries(lhrMetrics).map(([k,pick])=>[k,pick(j)]));
};
const cdp=(file)=>{
 const j=read(file);
 const fcp=data=>data.entries.paint.find(v=>v[0]==='first-contentful-paint')?.[1];
 return {
  coldFcp:fcp(j.cold),coldLcp:j.cold.entries.lcp.at(-1)?.[0],warmFcp:fcp(j.warm),warmLcp:j.warm.entries.lcp.at(-1)?.[0],
  startupTask:Math.max(0,...j.cold.entries.long.filter(t=>t[0]<3500).map(t=>t[1])),
  frameP50:j.scroll.frameMedian,frameP95:j.scroll.frameP95,event:j.scroll.maxEvent,
  coldLcpCandidates:j.cold.entries.lcp,warmLcpCandidates:j.warm.entries.lcp,errors:j.errors,y:j.scroll.y,
 };
};
function compare(pick) {
 const measurements=Object.fromEntries(variants.map(label=>[label,numbers.map(i=>pick(label,i))]));
 const result={measurements,summary:{}};
 for(const key of Object.keys(measurements.baseline[0])){
  const a=measurements.baseline.map(row=>row[key]),b=measurements.candidate.map(row=>row[key]);
  if(a.some(v=>!Number.isFinite(v))||b.some(v=>!Number.isFinite(v)))continue;
  result.summary[key]={baseline:summary(a),candidate:summary(b),pairedDelta:summary(b.map((v,i)=>v-a[i])),pairedRelative:a.every(Boolean)?summary(b.map((v,i)=>(v-a[i])/a[i]*100)):null};
 }
 return result;
}
const data={
 lighthouse:compare((p,i)=>lighthouse('paired-'+p+'-'+i+'-lh1.json')),
 cdp:compare((p,i)=>cdp('perf/paired-'+p+'-'+i+'/paired-1.json')),
 trials:Object.fromEntries(['initial','a','b','c','d','e','font'].filter(p=>fs.existsSync(path.join(stage,p+'-lh1.json'))).map(p=>[
  p, (p==='initial'?[1,2,3]:[1,2]).filter(i=>fs.existsSync(path.join(stage,p+'-lh'+i+'.json'))).map(i=>lighthouse(p+'-lh'+i+'.json'))
 ])),
};
const fname=path.join(stage,'metrics.json');
fs.writeFileSync(fname,JSON.stringify(data,null,2));
const keys=['performance','lcp','fcp','tbt','cls','reflow','bytes','evaluate','interactive'];
for(const [group,rows] of Object.entries(data)){
 if(!rows.summary)continue;
 for(const [key,item] of Object.entries(rows.summary)){
  if(group==='lighthouse'&&!keys.includes(key))continue;
  console.log(group.padEnd(11),key.padEnd(13), ...Object.values(item).map(o=>o?[o.median,o.min,o.max,o.iqr].map(x=>Math.round(x*10)/10).join(' / '):'—'));
 }
}
const stats=variants.map(x=>({label:x,rows:data.cdp.measurements[x].map(j=>[j.coldLcpCandidates.length,j.warmLcpCandidates.at(-1)?.slice(0,3)])}));
console.log(JSON.stringify(stats));
