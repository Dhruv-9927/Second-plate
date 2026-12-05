import {createWorker,PSM} from 'tesseract.js';
import {parseMenuWords} from '../lib/menu-parser';
import assert from 'node:assert/strict';
import path from 'node:path';
async function main(){const worker=await createWorker('eng',1,{langPath:path.resolve('public/ocr'),cacheMethod:'none'});try{await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});const {data}=await worker.recognize('public/sample-menu-ocr.png',{}, {text:true,blocks:true});const words=data.blocks?.flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words)))??[];const r=parseMenuWords(words,data.text);console.log(JSON.stringify({ocrConfidence:data.confidence,...r},null,2));assert.equal(r.found,21);assert.match(r.cells[0][0],/Poha.*milk/i);assert.match(r.cells[6][2],/Rajma.*roti/i);}finally{await worker.terminate();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
