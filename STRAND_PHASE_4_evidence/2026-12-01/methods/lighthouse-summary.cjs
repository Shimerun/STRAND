const fs = require('node:fs'),path=require('node:path');
const labels=['before','after'];
const keys=['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','total-byte-weight'];
const data={samples:[],summary:{}};
const stats=values=>({median:[...values].sort((a,b)=>a-b)[1],min:Math.min(...values),max:Math.max(...values)});
for(let pair=1;pair<=3;pair++){
  const order=pair===2?['after','before']:labels;
  for(const phase of order){
    const r=JSON.parse(fs.readFileSync(path.join(__dirname,'p4-'+phase+'-'+pair+'-lh1.json'),'utf8'));
    if(r.runtimeError)throw Error(JSON.stringify(r.runtimeError));
    const scores=Object.fromEntries(Object.entries(r.categories).map(([label,{score}])=>[label,score*100]));
    const values=Object.fromEntries(keys.map(key=>[key,r.audits[key].numericValue]));
    data.samples.push({phase,pair,version:r.lighthouseVersion,settings:r.configSettings.throttling,scores,values});
  }
}
for(const label of labels){
  const rows=data.samples.filter(sample=>sample.phase===label);
  data.summary[label]=Object.fromEntries([
    ...Object.keys(rows[0].scores).map(key=>[key,stats(rows.map(row=>row.scores[key]))]),
    ...keys.map(key=>[key,stats(rows.map(row=>row.values[key]))])
  ]);
}
fs.writeFileSync(path.join(__dirname,'lighthouse-summary.json'),JSON.stringify(data,null,2));
console.log(JSON.stringify(data.summary,null,2));