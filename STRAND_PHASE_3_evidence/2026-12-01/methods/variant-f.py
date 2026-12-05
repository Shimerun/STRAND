from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'src/components/scissors/ScissorsLayer.jsx'
s=p.read_text(encoding='utf8')
a=s.index("  import('three')")
b=s.index("    .then(() => import('./Scissors3D.jsx'))",a)
s=s[:a]+'''  import('./catalogue.js')
    .then(nextTask)
'''+s[b:]
p.write_text(s,encoding='utf8')
p=root/'src/components/scissors/catalogue.js'
p.write_text('''import { extend } from '@react-three/fiber';
import { AxesHelper, DirectionalLight, Group, Mesh, PlaneGeometry, ShadowMaterial } from 'three';

extend({ AxesHelper, DirectionalLight, Group, Mesh, PlaneGeometry, ShadowMaterial });
''',encoding='utf8')
p=root/'vite.config.js'
s=p.read_text(encoding='utf8')
s=s.replace("plugins: [react(), siteMeta()],",'''plugins: [react(), siteMeta(), {
    name: 'lab-selective-three-catalogue',
    enforce: 'pre',
    transform(source, id) {
      if (!id.replaceAll('\\\\', '/').endsWith('/@react-three/fiber/dist/react-three-fiber.esm.js')) return;
      const from = 'React.useMemo(() => extend(THREE), []);';
      if (!source.includes(from)) throw new Error('Unexpected version of Canvas');
      return source.replace(from, '');
    },
  }],''')
p.write_text(s,encoding='utf8')
