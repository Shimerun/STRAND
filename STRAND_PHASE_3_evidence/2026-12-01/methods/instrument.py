from pathlib import Path
import sys
p=Path(sys.argv[1])/'src/App.jsx'
s=p.read_text(encoding='utf8')
s=s.replace('import { lazy,', 'import { Profiler, lazy,',1)
s=s.replace('const Cursor =',"""const sampleCommit = (id, phase, actual, base, start, commit) => {
  if (!window.reactSamples) window.reactSamples = [];
  window.reactSamples.push({ id, phase, actual, base, start, commit });
};
const Cursor =""",1)
for component in ['Header','About','Services','Team','Works','Reviews','Booking','Contacts','Footer','ScissorsLayer','MobileBar']:
    src=f'<{component} />'
    if component=='MobileBar':
        src='<MobileBar tallHero={tallHero} />'
    assert src in s, component
    s=s.replace(src,f'<Profiler id="{component}" onRender={{sampleCommit}}>{src}</Profiler>',1)
s=s.replace('        <Hero tall={','        <Profiler id="Hero including About" onRender={sampleCommit}><Hero tall={',1)
s=s.replace('        </Hero>','        </Hero></Profiler>',1)
p.write_text(s,encoding='utf8')