import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(import.meta.url);
const root = join(dirname(script), '..');

// The geometry worker does not render. Only include Three's math and core
// classes, and collapse the importScripts waterfall into one same-origin file.
export async function cityWorkerBytes() {
  const core = createRequire(import.meta.url).resolve('three/src/Three.Core.js');
  const bundle = await build({
    absWorkingDir: root,
    entryPoints: ['src/components/city3d/city-geometry.worker.ts'],
    bundle: true, write: false, minify: true, legalComments: 'eof',
    format: 'iife', platform: 'browser', target: 'es2020',
    plugins: [{
      name: 'geometry-core',
      setup(builder) { builder.onResolve({filter: /^three$/}, () => ({ path: core })); },
    }],
    // Fetching the selected pack and terrain is always the page's job.
    // The worker can request an unversioned alternate DEM from a custom map.
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.NEXT_PUBLIC_CITY_CDN': '""',
      'process.env.NEXT_PUBLIC_CITY_PACK_VERSION': '""',
      'process.env.NEXT_PUBLIC_CITY_TERRAIN_VERSION': '""',
      'process.env.NEXT_PUBLIC_CITY_PACKED_TERRAIN': '""',
      'process.env.NEXT_PUBLIC_CITY_TEXTURES': '"{}"',
      'process.env.NEXT_PUBLIC_CITY_DETAIL_VERSION': '""',
    },
  });
  return bundle.outputFiles[0].contents;
}

async function generate() {
  const bytes = await cityWorkerBytes();
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const folder = join(root, 'public/assets/city3d/packed');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'geometry-' + version + '.js'), bytes);
  writeFileSync(join(folder, 'geometry-version.txt'), version);
  console.log('City geometry worker', version, bytes.length, 'bytes');
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  generate().catch(error => { console.error(error); process.exitCode = 1; });
}
