import { writeFile, rename } from 'node:fs/promises';
import { generateLandmarkGrain } from '../src/lib/landmark-grain.ts';

const path = 'public/assets/city3d/landmark-grain.bin';
const bytes = await generateLandmarkGrain();
await writeFile(path + '.tmp', bytes);
await rename(path + '.tmp', path);
console.log(path, bytes.length, 'bytes');
