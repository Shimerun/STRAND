const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const work=process.cwd();
const root=path.join(work,'STRAND_PHASE_4_evidence','2026-12-01');
const report=path.join(work,'STRAND_PHASE_4_QA_2026-12-01.md');
const read=(p)=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,''));
let links=0;
for (const file of [report,path.join(root,'INDEX.md')]) {
  const text=fs.readFileSync(file,'utf8');
  assert.ok(!text.includes('<!--'), file);
  for(const [,url] of text.matchAll(/\[[^\]\n]+\]\(([^)\n]+)\)/g)){
    if(/^(https?:|#)/.test(url))continue;
    assert.ok(fs.existsSync(path.resolve(path.dirname(file),url.split('#')[0])),file+': '+url);
    links++;
  }
}
for(const size of ['390x844','1440x900']){
  const pathFor=p=>path.join(root,'visual','contrast',p+'-'+size+'.png');
  assert.ok(fs.readFileSync(pathFor('before')).equals(fs.readFileSync(pathFor('after'))),size);
}
assert.equal(read('production/robots-root.json').http,404);
const results=read('qa/landmarks-menu-hours.json');
assert.equal(Object.keys(results).length,3);
for(const value of Object.values(results)) {
  assert.equal(value.menuFocus,true);
  assert.ok(value.gridFocus && value.gridCount>=9);
  assert.match(value.hours[0],/зачинено.*10:00/iu);
  assert.match(value.hours[1],/відчинено.*21:00/iu);
}
const lh=read('performance/lighthouse-summary.json');
assert.equal(lh.samples.length,6);
assert.equal(lh.summary.after.performance.median,93);
assert.ok(lh.summary.after.performance.min>90);
assert.equal(lh.summary.after['total-blocking-time'].median,57);
assert.ok(lh.summary.after['total-blocking-time'].max<150);
assert.equal(lh.summary.after['cumulative-layout-shift'].max,0);
for(const [version,entry] of [['before','index-CmYN1pU2.js'],['after','index-3ygQkXOy.js']]){
  for(let i=1;i<=3;i++){
    const run=read('performance/lighthouse/p4-'+version+'-'+i+'-lh1.json');
    assert.ok(run.audits['network-requests'].details.items.some(item=>item.url.endsWith(entry)),entry);
  }
}
const warm=read('performance/warm-cache.json');
assert.equal(warm.runs.length,12);
for(const run of warm.runs) {
  assert.deepEqual(run.errors,[]);
  if(run.phase==='phase4') {
    assert.equal(run.warm.lcp[0].time,run.warm.fcp);
    assert.equal(run.warm.lcp.at(-1).file,'about.webp');
    assert.ok(run.warm.resources.some(r=>r.url.endsWith('/index-3ygQkXOy.js') && r.transfer===0));
  }
}
console.log('Verified',links,'local links, six Lighthouse reports from the intended entries, twelve CDP runs, menu and hours in three browsers, and two pixel-identical controls.');