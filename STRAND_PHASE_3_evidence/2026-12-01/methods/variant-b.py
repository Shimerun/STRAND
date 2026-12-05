from pathlib import Path
import sys
root=Path(sys.argv[1])
def edit(path, f):
    path=root/path
    path.write_text(f(path.read_text(encoding='utf8')), encoding='utf8', newline='\n')

def hero(s):
    s=s.replace('<>\n      <HeroFrame', '<div className="relative">\n      <HeroFrame',1)
    return s.replace('      </div> : children}\n    </>', '      </div> : children}\n    </div>',1)
edit('src/components/hero/Hero.jsx',hero)
edit('src/components/hero/HeroFrame.jsx',lambda s:s.replace('pointer-events-none relative z-10','pointer-events-none absolute inset-x-0 top-0 z-10'))
edit('vite/initialHero.js',lambda s:s.replace("el(HeroFrame, { id: TOP_ID, face: el(HeroContent, { photoUrl, form, initial: true }) }),","el('div', { className: 'relative' }, el(HeroFrame, { id: TOP_ID, face: el(HeroContent, { photoUrl, form, initial: true }) })),"))
edit('src/lib/scroll.js',lambda s:s.replace("const PLACE_ANCHORS = 'main > section[id],", "const PLACE_ANCHORS = '#top, main > section[id],"))
def measure(s):
    a=s.index('/**')
    b=s.index('export function',a)
    s=s[:a]+'''// CSS overlaps the hero and About. Measure the settled layout before paint for the moving layers.
'''+s[b:]
    s=s.replace('    const wrapper = underlay?.parentElement;\n','')
    s=s.replace("    let measured = '';\n    let raf = 0;", "    let measured = '';")
    a=s.index('    // Every read')
    b=s.index('      const frameWidth',a)
    s=s[:a]+'''    const measure = () => {
      const sectionHeight = section.offsetHeight;
'''+s[b:]
    s='\n'.join(line for line in s.split('\n') if 'wrapper.style.' not in line and 'Up to the top of the hero' not in line)
    a=s.index('    measure();')
    b=s.index('    observer.observe(section);',a)
    s=s[:a]+'''    // ResizeObserver runs after layout, so no geometry read forces layout inside React's commit.
    const observer = new ResizeObserver(measure);
'''+s[b:]
    s=s.replace('    if (cta) observer.observe(cta);', '    if (underlay) observer.observe(underlay);\n    if (cta) observer.observe(cta);')
    return s.replace('      cancelAnimationFrame(raf);\n','')
edit('src/components/hero/useHeroMeasure.js',measure)
edit('src/components/works/Corridor.jsx',lambda s:s.replace('    measure();\n    const observer', '    const observer',1))
