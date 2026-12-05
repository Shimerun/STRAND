from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'index.html'
s=p.read_text(encoding='utf8')
s='\n'.join(line for line in s.split('\n') if 'montserrat-latin' not in line)
p.write_text(s,encoding='utf8')
