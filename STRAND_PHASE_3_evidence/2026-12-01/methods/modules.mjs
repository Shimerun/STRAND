import { build } from 'file:///D:/Projects/STRAND/node_modules/vite/dist/node/index.js';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
const [root, out, mode='modules'] = process.argv.slice(2);
const trace = {
  name: 'phase3-module-weights',
  generateBundle(_options, bundle) {
    const rows=[];
    for (const [file, chunk] of Object.entries(bundle)) {
      if (chunk.type !== 'chunk') continue;
      const groups={}, modules=[];
      for (const [source, mod] of Object.entries(chunk.modules)) {
        const key=source.replaceAll('\\','/').split('/node_modules/').pop();
        const group=source.includes('/node_modules/')
          ? key.split('/').slice(0,key.startsWith('@') ? 2 : 1).join('/')
          : key.includes('/src/') ? key.split('/src/')[1].split('/').slice(0,3).join('/') : key;
        groups[group]=(groups[group]??0)+mod.renderedLength;
        modules.push([key.split('/src/').at(-1),mod.renderedLength]);
      }
      rows.push({file,entry:chunk.isEntry,imports:chunk.imports,dynamicImports:chunk.dynamicImports,groups:Object.entries(groups).sort((a,b)=>b[1]-a[1]),modules:modules.sort((a,b)=>b[1]-a[1])});
    }
    writeFileSync(join(here,out+'-modules.json'),JSON.stringify(rows,null,2));
  },
};
process.env.VITE_SITE_URL='https://audit.invalid';
delete process.env.VITE_BOOKING_ENDPOINT;
const profiling=mode==='profile';
await build({
  root, plugins:[trace],
  resolve:profiling?{alias:[{find:/^react-dom\/client$/,replacement:'react-dom/profiling'}]}:undefined,
  build:{ outDir:join(here,out),emptyOutDir:true,write:profiling,sourcemap:true },
  logLevel:'warn',
});