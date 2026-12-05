import {mkdir,copyFile,readdir} from 'node:fs/promises';
import path from 'node:path';
const out=path.resolve('public/ocr');await mkdir(out,{recursive:true});
await copyFile('node_modules/tesseract.js/dist/worker.min.js',path.join(out,'worker.min.js'));
for(const file of await readdir('node_modules/tesseract.js-core'))if(/\.wasm(\.js)?$/.test(file))await copyFile(path.join('node_modules/tesseract.js-core',file),path.join(out,file));
await copyFile('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',path.join(out,'eng.traineddata.gz'));
console.log('Local OCR worker, WASM and English model prepared.');
