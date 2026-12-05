const fs=require('node:fs');
const {join}=require('node:path');
const {gunzipSync}=require('node:zlib');
const assert=require('node:assert/strict');
const base='https://shimerun.github.io/STRAND/';
const fixture=path=>join(__dirname,'pages',path);
const out=join(__dirname,'deployment.json');

function summary(html) {
  const tags=(pattern)=>[...html.matchAll(pattern)].map(m=>m[1]);
  const ld=JSON.parse(tags(/<script type="application\/ld\+json">([^<]+)<\/script>/g)[0]??'null');
  return {
    lang: tags(/<html lang="([^"]+)"/g)[0], title: tags(/<title>([^<]*)<\/title>/g)[0],
    description:tags(/<meta name="description" content="([^"]+)"/g)[0],
    canonical:tags(/<link rel="canonical" href="([^"]+)"/g)[0],
    openGraph:Object.fromEntries([...html.matchAll(/<meta property="og:([^"]+)" content="([^"]+)"/g)].map(m=>m.slice(1,3))),
    card:tags(/<meta name="twitter:card" content="([^"]+)"/g)[0],
    headings:tags(/<h1(?: [^>]*)?>([^<]*)<\/h1>/g),
    inlineAnchors:tags(/data-hero-action="([^"]+)"/g),
    langAddressType:ld?.address?.['@type'],
    structured:ld && {type:ld['@type'],name:ld.name,url:ld.url,image:ld.image,place:ld.address?.addressLocality,hasHours:!!ld.openingHoursSpecification?.length},
    refs: [...new Set([...html.matchAll(/(?:src|href)="(\/STRAND\/[^"]+)"/g)].map(m=>m[1]))],
  };
}

async function get(url) {
  const r=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{'accept-encoding':'gzip,br'}});
  const headers=Object.fromEntries(['cache-control','content-encoding','content-type','etag','last-modified','age'].map(k=>[k,r.headers.get(k)]));
  return {status:r.status,url:r.url,headers,text:/text|javascript|css|xml/.test(headers['content-type']??'') ? await r.text() : (await r.arrayBuffer(),null)};
}

(async()=>{
  const html=fs.readFileSync(fixture('index.html'),'utf8');
  const built={html:summary(html),robots:fs.readFileSync(fixture('robots.txt'),'utf8'),sitemap:fs.readFileSync(fixture('sitemap.xml'),'utf8')};
  built.present = built.html.refs.map(path=>[path,fs.existsSync(fixture(path.slice('/STRAND/'.length)))]);
  assert.equal(built.html.canonical,base);
  assert.equal(built.html.headings.length,1);
  assert.ok(built.present.length && built.present.every(x=>x[1]));
  assert.ok(built.sitemap.includes('<loc>'+base+'</loc>'));
  const remote=await get(base);
  const published={page:{...remote,text:undefined},html:summary(remote.text??'')};
  const refs=[...new Set(['robots.txt','sitemap.xml','images/hero.webp',...(published.html.openGraph.image?[published.html.openGraph.image]:[]),...published.html.refs])];
  const external=[];
  await Promise.all(refs.map(async path=>{
    const url=new URL(path,base).href;
    try {
      const item=await get(url);
      if(/robots\.txt|sitemap\.xml/.test(path)) return published[path]=item;
      if(item.headers['content-type']?.includes('javascript') && item.text) {
        const hosts=[...item.text.matchAll(/https?:\/\/([a-z\d-]+(?:\.[a-z\d-]+)+)/ig)].map(m=>m[1].toLowerCase());
        external.push(...hosts.filter(host=>/easyweek|google|instagram|analytics|appsscript/.test(host)));
      }
      (published.assets??={})[path]={...item,text:undefined};
    } catch(e) { (published.assets??={})[path]={error:e.message}; }
  }));
  published.externalHosts=[...new Set(external)].sort();
  fs.writeFileSync(out,JSON.stringify({built,published},null,2));
  console.log(JSON.stringify({built:{canonical:built.html.canonical,h1:built.html.headings.length,assets:built.present.length},published:{status:published.page.status,canonical:published.html.canonical??null,h1:published.html.headings.length,assets:Object.fromEntries(Object.entries(published.assets??{}).map(([k,v])=>[k,v.status??v.error])),externalHosts:published.externalHosts}}));
})().catch(e=>{console.error(e);process.exitCode=1;});
