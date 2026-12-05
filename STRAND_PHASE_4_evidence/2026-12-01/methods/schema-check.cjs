const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const folder = process.argv[2] || 'before';
(async () => {
  const schema = await fetch('https://schema.org/version/latest/schemaorg-current-https.jsonld', {signal: AbortSignal.timeout(14000)});
  assert.equal(schema.status, 200);
  const { '@graph': entries } = await schema.json();
  const ids = new Set(entries.map(entry=>entry['@id']));
  const html = fs.readFileSync(join(__dirname,folder,'index.html'),'utf8');
  const subject = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  const vocabulary = ['BarberShop','HairSalon',subject['@type']].map(type=>[type,ids.has('schema:'+type)||ids.has('https://schema.org/'+type)]);
  const result = {folder,registry:schema.url,type:subject['@type'],vocabulary,valid:vocabulary.at(-1)[1]};
  fs.writeFileSync(join(__dirname,'schema-'+folder+'.json'),JSON.stringify(result,null,2));
  console.log(result);
  assert.ok(result.valid,'Business type must exist in current Schema.org vocabulary');
})().catch(error=>{console.error(error);process.exitCode=1;});