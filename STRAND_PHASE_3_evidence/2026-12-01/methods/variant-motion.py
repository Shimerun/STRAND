from pathlib import Path
import sys,re
root=Path(sys.argv[1])
for p in (root/'src').rglob('*.jsx'):
    text=p.read_text(encoding='utf8')
    new=re.sub(r"(import \{[^}]*?)\bmotion\b([^}]*\} from 'framer-motion';)",r"\1m as motion\2",text)
    if new != text: p.write_text(new,encoding='utf8')
p=root/'src/main.jsx'
s=p.read_text(encoding='utf8')
s="import { LazyMotion, domMax } from 'framer-motion';\n"+s
s=s.replace('    <BookingProvider>','    <LazyMotion features={domMax} strict><BookingProvider>')
s=s.replace('    </BookingProvider>','    </BookingProvider></LazyMotion>')
p.write_text(s,encoding='utf8')
