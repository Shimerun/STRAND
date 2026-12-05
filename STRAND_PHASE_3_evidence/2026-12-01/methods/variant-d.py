from pathlib import Path
import sys
root=Path(sys.argv[1])
for path, name in [('src/components/team/Team.jsx','BarberProfile'),('src/components/works/Works.jsx','Lightbox')]:
    p=root/path
    s=p.read_text(encoding='utf8')
    if name=='BarberProfile':
        s="import { lazy, Suspense } from 'react';\n"+s
    else:
        s=s.replace('import { useCallback,','import { lazy, Suspense, useCallback,',1)
    s=s.replace(f"import {name} from './{name}.jsx';\n",'')
    k=s.index('\n\n')
    s=s[:k]+f"\n\nconst {name} = lazy(() => import('./{name}.jsx'));"+s[k:]
    s=s.replace('<AnimatePresence', '<Suspense fallback={null}>\n        <AnimatePresence',1)
    s=s.replace('</AnimatePresence>,','</AnimatePresence>\n        </Suspense>,',1)
    p.write_text(s,encoding='utf8',newline='\n')