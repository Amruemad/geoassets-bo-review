// Build step (TASK-014b): writes .br and .gz copies next to every compressible file in web/dist, so Caddy can
// serve them with "file_server { precompressed br gzip }" instead of compressing on every request.
// Usage: node docker/precompress.mjs web/dist
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const COMPRESSIBLE = /\.(js|mjs|css|json|html|svg|wasm|pbf|txt|map)$/i;
const MIN_BYTES = 1024;
let files = 0;
let before = 0;
let afterBr = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (COMPRESSIBLE.test(name) && statSync(path).size >= MIN_BYTES) {
      const data = readFileSync(path);
      const br = brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: data.length } });
      writeFileSync(`${path}.br`, br);
      writeFileSync(`${path}.gz`, gzipSync(data, { level: 9 }));
      files += 1;
      before += data.length;
      afterBr += br.length;
    }
  }
}

const dir = process.argv[2];
if (!dir) throw new Error('usage: node precompress.mjs <folder>');
walk(dir);
console.log(`precompressed ${files} files: ${(before / 1e6).toFixed(1)} MB -> ${(afterBr / 1e6).toFixed(1)} MB (brotli)`);
