const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const args=process.argv.slice(2);
const phases=args.length?args:['before','release'];
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,name),'utf8'));
const round=x=>Math.round(x*10)/10;
const info={};
for(const label of phases){
 const dir=path.join('perf',label);
 const data=read(path.join(dir,'diagnostic-1.json'));
 const raw=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,dir,'diagnostic-1-trace.json.gz'))));
 const events=raw.traceEvents;
 const mains=new Set(events.filter(e=>e.ph==='M'&&e.name==='thread_name'&&e.args?.name==='CrRendererMain').map(e=>e.pid+':'+e.tid));
 const isMain=e=>mains.has(e.pid+':'+e.tid);
 const timed=events.filter(e=>e.ph==='X' && e.dur>0 && isMain(e));
 const tti=timed.filter(e=>(e.name==='RunTask'||e.name==='ThreadControllerImpl::RunTask')&&e.dur>50000).sort((a,b)=>b.dur-a.dur).slice(0,12);
 const sample=timed.filter(e=>['FunctionCall','EvaluateScript','EventDispatch','Layout','UpdateLayoutTree','Paint','MinorGC','MajorGC','V8.GC_SCAVENGER'].includes(e.name));
 const top=tti.map(e=>{
  const slice=sample.filter(s=>s.pid===e.pid&&s.tid===e.tid&&s.ts>=e.ts&&s.ts<=e.ts+e.dur);
  return {duration:round(e.dur/1000),inside:slice.sort((a,b)=>b.dur-a.dur).slice(0,7).map(v=>[v.name,round(v.dur/1000),v.args?.data?.url?.split('/').at(-1)??v.args?.data?.type??null])};
 });
 const gpu={};
 for(const [name,values] of Object.entries({cold:data.cold.gpu,warm:data.warm.gpu,duringScenario:data.scroll.gpu})){
  const rows=(values??[]).filter(x=>x[1]!=='getContext'||x[4]==='webgl2');
  gpu[name]={calls:rows.length,first:rows.slice(0,12),slowest:rows.slice().sort((a,b)=>b[3]-a[3]).slice(0,10)};
 }
 info[label]={traceEvents:events.length,rendererThreads:mains.size,longestMainThreadTasks:top,gpu,errors:data.errors};
 console.log(label,JSON.stringify({top:top.slice(0,2),coldContext:gpu.cold.first.filter(x=>x[1]==='getContext'),warmContext:gpu.warm.first.filter(x=>x[1]==='getContext'),slowestGPU:gpu.duringScenario.slowest.slice(0,2),errs:data.errors}));
}
fs.writeFileSync(path.join(__dirname,'trace-summary.json'),JSON.stringify(info,null,2));