from pathlib import Path
import sys,re
root=Path(sys.argv[1])
def edit(path, f):
    p=root/path
    p.write_text(f(p.read_text(encoding='utf8')),encoding='utf8',newline='\n')

edit('src/lib/scroll.js',lambda s:re.sub(r"const PLACE_ANCHORS = '[^']+';", "const PLACE_ANCHORS = 'main section[id], footer';", s))
edit('src/components/hero/HeroFrame.jsx',lambda s:s.replace("import React from 'react';","import React from 'react';\nimport { motion } from 'framer-motion';\nimport { TOP_ID } from '../../lib/scroll.js';").replace("({ id, Div = 'div', sectionRef", "({ sectionRef").replace("id={id}","id={TOP_ID}").replace('<Div','<motion.div').replace('</Div>','</motion.div>'))
edit('vite/initialHero.js',lambda s:s.replace('MAIN_ID, TOP_ID','MAIN_ID').replace('id: TOP_ID, face:','face:'))
def polish_hero(s):
    s=s.replace('TOP_ID, scrollToId','scrollToId').replace('<HeroFrame id={TOP_ID} Div={motion.div} sectionRef={sectionRef} frameRef={frameRef}', '<HeroFrame\n        sectionRef={sectionRef}\n        frameRef={frameRef}')
    for start,stop in [('    {/* The cut-off strip:', '\n    </>\n  );'),('    {pinned && <CutSlivers', '\n    </>\n  );')]:
        a=s.index(start)
        b=s.index(stop,a)
        s=s[:a]+''.join('  '+line if line.strip() else line for line in s[a:b].splitlines(keepends=True))+s[b:]
    a=s.index('      {/* The underlay.')
    b=s.index('\n    </div>\n  );',a)
    s=s[:a]+'''      {/* About shares the hero's start and stays pinned for the same scroll distance. */}
      {pinned ? (
        <div data-hero-underlay>
          <div ref={underlayRef} className="sticky top-0">
            <PortalCamera.Provider value={cut.camera}>{children}</PortalCamera.Provider>
          </div>
          <div aria-hidden="true" {...PIN_ROOM} />
        </div>
      ) : children}'''+s[b:]
    return s
edit('src/components/hero/Hero.jsx',polish_hero)
def measure(s):
    s=s.replace("    const measure = () => {","    const measure = (entries) => {")
    s=s.replace("      if (key === measured) return;", "      if (key === measured && !entries.some(({ target }) => target === underlay)) return;")
    return s
edit('src/components/hero/useHeroMeasure.js',measure)
edit('src/components/services/PriceMenu.jsx',lambda s:s.replace("  const [visited, setVisited] = useState(false);", "  // The summary and description are present immediately. Mount the booking controls once it opens.\n  const [visited, setVisited] = useState(false);"))
