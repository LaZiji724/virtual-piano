import { build } from 'esbuild';
import { stat } from 'node:fs/promises';
await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', outfile: 'showcase.js', minify: true, target: ['chrome100', 'safari16'], legalComments: 'eof' });
console.log(`Built showcase.js (${Math.round((await stat('showcase.js')).size / 1024)} KB)`);
