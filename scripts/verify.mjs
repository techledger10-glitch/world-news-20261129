import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { decodePNG, encodePNG, downscale } from './png.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pngPath = join(root, 'entry.png');
let failures = 0;
const ok = (cond, msg) => {
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + msg);
  if (!cond) failures++;
};

// 1. PNG signature
const buf = readFileSync(pngPath);
ok(buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', 'PNG signature');

// 2. dimensions 1024x1024
const img = decodePNG(buf);
ok(img.width === 1024 && img.height === 1024, `dimensions 1024x1024 (got ${img.width}x${img.height})`);

// 3. size <= 1 MiB
ok(buf.length <= 1048576, `bytes <= 1048576 (got ${buf.length})`);

// 4. determinism: run main.ts twice into two temp dirs, compare bytes
const d1 = mkdtempSync(join(tmpdir(), 'newsday-a-'));
const d2 = mkdtempSync(join(tmpdir(), 'newsday-b-'));
execFileSync(process.execPath, [join(root, 'main.ts')], { env: { ...process.env, MAKEFUN_OUTPUT_DIR: d1 } });
execFileSync(process.execPath, [join(root, 'main.ts')], { env: { ...process.env, MAKEFUN_OUTPUT_DIR: d2 } });
const o1 = readFileSync(join(d1, 'entry.png'));
const o2 = readFileSync(join(d2, 'entry.png'));
ok(o1.equals(buf) && o2.equals(buf) && o1.equals(o2), 'main.ts run twice writes identical bytes matching entry.png');

// 5. 300px thumb
const outDir = join(root, 'out');
mkdirSync(outDir, { recursive: true });
const thumb = downscale(img, 300, 300);
writeFileSync(join(outDir, 'thumb.png'), encodePNG(thumb.width, thumb.height, thumb.data));
ok(existsSync(join(outDir, 'thumb.png')) && statSync(join(outDir, 'thumb.png')).size > 0, 'out/thumb.png written (300px)');

console.log(failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED');
process.exit(failures === 0 ? 0 : 1);
