const fs = require('node:fs');
const {join} = require('node:path');
const {gunzipSync} = require('node:zlib');
const assert = require('node:assert/strict');
const read = name=>JSON.parse(fs.readFileSync(join(__dirname,name),'utf8'));
const median = list => {
  const x = [...list].sort((a,b)=>a-b), i = Math.floor(x.length/2);
  return x.length%2 ? x[i] : (x[i-1]+x[i])/2;
};
const stats = list => ({median:median(list), min:Math.min(...list),max:Math.max(...list),samples:list});
const plain = read('corridor-plain.json'), probe=read('corridor-paired-decode.json');
assert.equal(plain.runs.length,5);
assert.equal(probe.runs.length,8);
const overview = group => {
  return [0,1,2].map(i=> {
    const rows = group.map(r=>r.passes[i]);
    return {
      p95:stats(rows.map(r=>r.p95)), over50:stats(rows.map(r=>r.over50)),
      layout:stats(rows.map(r=>r.layoutMs)), style:stats(rows.map(r=>r.styleMs)), script:stats(rows.map(r=>r.scriptMs)),
      initialPhotos:stats(rows.map(r=>r.startImages.filter(p=>p.loaded).length)),
      photosDuringPass:stats(rows.map(r=>r.resources.filter(e=>e.end>=r.start && e.end<r.end).length))
    };
  });
};
const trace = JSON.parse(gunzipSync(fs.readFileSync(join(__dirname,'corridor-trace-trace.json.gz')))).traceEvents;
const wanted = [
  'Decode Image','ImageDecodeTask','PaintImage','RasterTask','Paint','Layout','UpdateLayer','Layerize',
  'UpdateLayoutTree','PrePaint','Commit','FunctionCall','FireAnimationFrame','RunTask','GPUTask','DrawFrame',
  'CompositeLayers','MajorGC','MinorGC'
];
const windows = [0,1,2].map(i => {
  const start=trace.find(e=>e.name==='corridor-pass-'+i+'-start');
  const end=trace.find(e=>e.name==='corridor-pass-'+i+'-end');
  assert.ok(start && end);
  const events = trace.filter(e=>e.ts>=start.ts && e.ts<end.ts && e.ph==='X');
  const selected = {};
  for(const key of wanted) {
    const samples=events.filter(e=>e.name===key);
    const main=samples.filter(e=>e.pid===start.pid && e.tid===start.tid);
    const count=samples.length;
    if(count) selected[key]={count,main:main.length,totalMs:samples.reduce((a,e)=>a+(e.dur??0),0)/1000,
      maxMs:Math.max(...samples.map(e=>e.dur??0))/1000};
  }
  const long = events.filter(e=> e.pid===start.pid && e.tid===start.tid && e.name==='RunTask' && e.dur>=25000)
    .map(e=>({offset:(e.ts-start.ts)/1000,ms:e.dur/1000,
      work:events.filter(s=>s!==e && s.pid===e.pid && s.tid===e.tid && s.ts>=e.ts && s.ts+s.dur<=e.ts+e.dur && s.dur>=1200)
        .sort((a,b)=>b.dur-a.dur).slice(0,7).map(s=>[s.name,s.dur/1000])}));
  return {pass:i+1,pid:start.pid,tid:start.tid,events:selected,long};
});
const warm=read('warm-cache.json');
assert.equal(warm.runs.length,12);
const cache = Object.fromEntries(['phase2','phase3','phase4'].map(phase=>{
  const rows=warm.runs.filter(row=>row.phase===phase);
  return [phase,{
    fcp:stats(rows.map(r=>r.warm.fcp)),
    h1:stats(rows.map(r=>r.warm.lcp.find(e=>e.tag==='H1').time)),
    lcp:stats(rows.map(r=>r.warm.lcp.at(-1).time)), cold:stats(rows.map(r=>r.cold.lcp.at(-1).time)),
    candidate:rows.map(r=>[r.warm.lcp.at(-1).tag,r.warm.lcp.at(-1).file,r.warm.lcp.at(-1).hitSection])
  }];
}));
const pairs=Array.from({length:4},(_,i)=>{
  const rows=Object.fromEntries(warm.runs.filter(r=>r.pair===i+1).map(r=>[r.phase,r]));
  return {pair:i+1, h1Shift:rows.phase3.warm.lcp[0].time-rows.phase2.warm.lcp[0].time,
    candidateShift:rows.phase4.warm.lcp.at(-1).time-rows.phase3.warm.lcp.at(-1).time};
});
const data={corridor:{plain:overview(plain.runs),probe:{control:overview(probe.runs.filter(r=>!r.stage)),decode:overview(probe.runs.filter(r=>r.stage))},trace:windows},cache,pairs};
fs.writeFileSync(join(__dirname,'analysis.json'),JSON.stringify(data,null,2));
console.log(JSON.stringify({plain:data.corridor.plain.map(r=>r.p95),prep:data.corridor.probe.decode[0].p95,control:data.corridor.probe.control[0].p95,cache,trace:windows.map(r=>[r.pass,r.events['Decode Image'],r.events.RasterTask,r.events.Layout,r.events.Paint,r.long])},null,2));