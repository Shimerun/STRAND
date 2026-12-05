const fs = require('node:fs');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function read(url, headers) {
  try {
    const response = await fetch(url,{headers,signal:AbortSignal.timeout(14000)});
    const html = await response.text();
    return {status:response.status, url:response.url, contentType:response.headers.get('content-type'),
      headerTitle:html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1].trim() ?? null,
      html, cache:response.headers.get('cache-control'), encoding:response.headers.get('content-encoding')};
  } catch (error) {
    return {error:error.cause?.code ?? error.name};
  }
}

async function main() {
  const {site} = await import(pathToFileURL(join(process.cwd(),'src','data','site.js')));
  const {easyweekLink} = await import(pathToFileURL(join(process.cwd(),'src','lib','easyweek.js')));
  const pickPair = Object.entries(site.booking.externalServices).flatMap(([barber,services]) =>
    Object.keys(services).map(service=>({barber,service,...easyweekLink(barber,service)}))).find(link=>link.choice==='time');
  const pages = [
    {kind:'general',...easyweekLink()},
    ...site.team.map(person=>({kind:person.slug,...easyweekLink(person.slug)})),
    {kind:'preselected-service',...pickPair}
  ];
  for (const link of pages) {
    const url = new URL(link.url);
    assert.equal(url.hostname,'booking.easyweek.com.ua');
    const {html,...reply} = await read(url);
    link.reply = reply;
    link.hasAppRoot = /id=["'](?:root|app|__nuxt|__next)["']/i.test(html??'');
  }
  const place = encodeURIComponent(site.name+' '+site.ui.brand.sub+', '+site.address);
  const maps=[];
  for (const [kind,url] of [
    ['directions','https://www.google.com/maps/dir/?api=1&destination='+place],
    ['place search','https://www.google.com/maps/search/?api=1&query='+place],
    ['embed','https://www.google.com/maps?q='+place+'&output=embed']
  ]) {
    const {html,...out} = await read(url);
    maps.push({kind,...out});
  }
  const published = await read('https://shimerun.github.io/STRAND/',{'accept-encoding':'gzip'});
  const entry = published.html?.match(/<script[^>]+src="([^"]+index-[^"]+\.js)"/)?.[1];
  const reply = entry ? await read(new URL(entry,published.url),{'accept-encoding':'gzip'}) : null;
  const app = reply?.html ?? '';
  const output = {
    pages,maps,published:{status:published.status,entry,hasBuildTimeH1:/<h1\b/.test(published.html??''),
      possibleAppsScriptConfig:/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/.test(app),
      bodyMentionsOlderEasyWeek:app.includes('booking.easyweek.com.ua'),cache:published.cache,encoding:published.encoding}
  };
  fs.writeFileSync(join(__dirname,'external.json'),JSON.stringify(output,null,2));
  console.log(JSON.stringify({booking:pages.map(x=>[x.kind,x.reply.status??x.reply.error,x.reply.headerTitle]),maps:maps.map(m=>[m.kind,m.status??m.error]),published:output.published}));
}
main().catch(err=>{console.error(err);process.exitCode=1;});