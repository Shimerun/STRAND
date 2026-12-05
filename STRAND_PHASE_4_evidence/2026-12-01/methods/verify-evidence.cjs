const assert = require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.argv[2] ?? __dirname;
const temp=process.argv[3] ?? __dirname;
const read=(file)=>JSON.parse(fs.readFileSync(path.join(base,file),'utf8'));
const flaws=[];
function failedFields(value, where){
  if (!value || typeof value!=='object')return;
  if (typeof value.error==='string' && value.error.length) flaws.push([where,value.error]);
  if (Array.isArray(value.errors) && value.errors.length) flaws.push([where,value.errors]);
  for (const [key,child] of Object.entries(value)) {
    if (key!=='error'&&key!=='errors') failedFields(child,where+'/'+key);
  }
}
let anchors=0,startup=0,journeys=0,axe=0,axeIncomplete=0,flowCases=0,responsive=0;
const browser={};
for (const engine of ['chrome','webkit','firefox']){
  const root='qa/browser/'+engine;
  const startupFile='qa/startup/'+engine+'.json';
  const handoff=read(startupFile);
  const anchorsFile=read('qa/anchors/'+engine+'.json');
  browser[engine]=handoff.browser;
  assert.equal(anchorsFile.data.length,8);
  anchors+=anchorsFile.data.length;
  assert.deepEqual(anchorsFile.errors,[]);
  for (const target of anchorsFile.data) {
    assert.equal(target.id,target.focus);
    assert.equal(target.headings,1);
    assert.ok(target.sameHeading);
  }
  assert.equal(Object.keys(handoff.results).length,6);
  startup+=Object.keys(handoff.results).length;
  failedFields(handoff, startupFile);
  for (const mode of ['failed-form','disabled-form']) {
    assert.ok(handoff.results[mode].y>0);
    assert.ok(handoff.results[mode].visible);
    assert.match(handoff.results[mode].phone,/^tel:\+/);
  }
  for (const mode of ['delayed-form','delayed-services','delayed-media'])
    assert.ok(handoff.results[mode].after.sameH1 && handoff.results[mode].after.sameCTA);
  const actions=read(root+'/journeys.json');
  const flows=read(root+'/checks.json');
  assert.equal(Object.keys(actions).length,8);
  journeys+=Object.keys(actions).length;
  flowCases+=Object.keys(flows).length;
  const booking=read(root+'/booking.json');
  assert.equal(booking.duplicatePosts,1);
  assert.equal(booking.posts,3);
  assert.ok(booking.invalid>=4);
  assert.equal(booking.initialFailureSlots,0);
  assert.equal(booking.calendarClosed,'false');
  for(const file of ['journeys','checks','booking','records-booking','records-flows','records-journeys'])
    failedFields(read(root+'/'+file+'.json'),root+'/'+file);
  for (const f of fs.readdirSync(path.join(base,root)).filter(f=>f.startsWith('axe-'))) {
    const run = read(root+'/'+f);
    assert.equal(run.violations.length,0,root+'/'+f);
    axe++;
    axeIncomplete+=run.incomplete.length;
  }
  const name=engine==='chrome'?'chromium':engine;
  const g=read('qa/responsive/after-'+name+'.json');
  const old=read('qa/responsive/before-'+name+'.json');
  assert.equal(g.results.length,old.results.length);
  assert.equal(g.results.length,engine==='chrome'?176:47);
  responsive+=g.results.length;
  for(const [i,row] of g.results.entries()){
    const control=old.results[i];
    assert.equal(row.key,control.key);
    assert.deepEqual(row.issues,[]);
    assert.equal(row.hero.pin,control.hero.pin,row.key+' / '+engine);
    assert.deepEqual(row.corridor,control.corridor,row.key+' / '+engine);
  }
  assert.deepEqual(g.errors,[]);
}
const stress=read('qa/graphics/stress.json');
assert.equal(Object.keys(stress).length,7);
failedFields(stress,'graphics stress');
const probes=read('qa/graphics/adaptive.json');
assert.equal(probes.counts.hidden,0);
assert.deepEqual(probes.sequence.map(m=>m.dpr),[1.25,1,null]);
const off=read('qa/graphics/offscreen-after.json');
assert.equal(off.draws,0);
assert.equal(off.clear,0);
assert.equal(stress['handoff while the cut is moving and recovery after context loss'].duplicates,0);
assert.equal(stress['handoff while the cut is moving and recovery after context loss'].gaps,0);
failedFields(read('qa/integrations/integration.json'),'integrations');
failedFields(read('qa/integrations/reviews-phase4.json'),'reviews');
assert.equal(read('production/schema-before.json').valid,false);
assert.equal(read('production/schema-pages.json').valid,true);
assert.deepEqual(read('production/pages-final.json').bundle.leaked,[]);
assert.deepEqual(flaws,[]);
const contrasts = read('qa/contrast-final.json');
assert.ok(contrasts.length>=26);
for (const {name,contrasts:samples} of contrasts) {
  for (const sample of samples) {
    assert.ok(sample.count>30);
    assert.equal(sample.below,0,name+' '+sample.selector);
  }
}

const modified=[];
function compare(directory){
  for(const e of fs.readdirSync(directory,{withFileTypes:true})){
    const file=path.join(directory,e.name);
    if(e.isDirectory())compare(file);
    else {
      const old=path.join(temp,'source-base',file);
      if(!fs.existsSync(old)||fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')!==fs.readFileSync(old,'utf8').replaceAll('\r\n','\n'))
        modified.push(file.replaceAll('\\','/'));
    }
  }
}
for (const root of ['src','vite']) compare(root);
assert.deepEqual(modified.sort(),[
  'src/components/hero/Hero.jsx','src/components/hero/HeroContent.jsx','src/components/hero/HeroLayout.js',
  'vite/initialHero.js','vite/siteMeta.js'
]);
const output = {browser,responsive,anchors,startup,journeys,flowCases,axe,axeIncomplete,
  stress:7,contrast:contrasts.length,modified};
fs.writeFileSync(path.join(base,'qa','summary.json'),JSON.stringify(output,null,2));
console.log(JSON.stringify(output));