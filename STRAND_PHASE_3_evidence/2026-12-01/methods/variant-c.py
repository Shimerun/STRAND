from pathlib import Path
import sys
p=Path(sys.argv[1])/'src/components/services/PriceMenu.jsx'
s=p.read_text(encoding='utf8')
a=s.index('    <ul className="price-menu')
b=s.index('  );',a)
block=s[a:b]
row=block[block.index('        <li key='):block.rindex('        </li>')+len('        </li>')]
row='\n'.join(line[4:] for line in row.splitlines()).replace('<li key={service.id}', '<li')
row=row.replace('<details name={GROUP} className="group/row">', '''<details name={GROUP} className="group/row" onToggle={(event) => {
        if (event.currentTarget.open) setVisited(true);
      }}>''')
row=row.replace('{new Set(Object.values(service.prices)).size > 1 ? <BarberPrices service={service} /> : <BookLink service={service} />}', '''{visited && (new Set(Object.values(service.prices)).size > 1
            ? <BarberPrices service={service} />
            : <BookLink service={service} />)}''')
s=s[:a]+'''    <ul className="price-menu border-t border-line lg:columns-2 lg:gap-x-16">
      {services.map((service) => <PriceRow key={service.id} service={service} />)}
    </ul>
'''+s[b:]
a=s.rindex('/**')
s=s[:a]+'''function PriceRow({ service }) {
  const [visited, setVisited] = useState(false);
  return (
'''+row+'''
  );
}

'''+s[a:]
s="import { useState } from 'react';\n"+s
p.write_text(s,encoding='utf8',newline='\n')
