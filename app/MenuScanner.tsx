'use client';
import {useEffect,useRef,useState} from 'react';
import type {Worker} from 'tesseract.js';
import {ScanLine,LoaderCircle} from 'lucide-react';
import {fullDays,mealNames,parseMenuText,parseMenuWords,ParsedMenu} from '@/lib/menu-parser';
import {readDailyGrid,DailyMenu} from '@/lib/daily-menu';
import DailyMenuReview from './DailyMenuReview';
import {Meal} from '@/lib/engine';
export default function MenuScanner({onApply,onDaily}:{onApply:(menu:Meal[][])=>void;onDaily:(menu:DailyMenu,section:string)=>void}){
 const [daily,setDaily]=useState<DailyMenu|null>(null);
 const [reviewDay,setReviewDay]=useState(0);
 const [photo,setPhoto]=useState(''),[text,setText]=useState(''),[result,setResult]=useState<ParsedMenu|null>(null),[busy,setBusy]=useState(false),[progress,setProgress]=useState(''),[error,setError]=useState(''),[reviewed,setReviewed]=useState(false),[rotation,setRotation]=useState(0);
 const worker=useRef<Worker|null>(null),cancelled=useRef(false),alive=useRef(true),input=useRef<HTMLInputElement|null>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;cancelled.current=true;void worker.current?.terminate();};},[]);
 useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo);},[photo]);
 function accept(next:ParsedMenu){setDaily(null);setReviewDay(0);setResult(next);setReviewed(false);setError(next.found?'':'Could not read the table. Crop out chat borders or try a clearer image. For a weekly menu, you can also paste labelled text.');}
 async function scan(){if(!photo)return;setBusy(true);setError('');setResult(null);setDaily(null);setReviewed(false);cancelled.current=false;
 try{
 const img=new Image();img.src=photo;await img.decode();if(img.width*img.height>30000000)throw new Error('Image is too large to process safely. Resize to under 30 megapixels.');
 const scale=Math.min(2,2600/Math.max(img.width,img.height));const w=Math.round(img.width*scale),h=Math.round(img.height*scale);
 const canvas=document.createElement('canvas');canvas.width=rotation%180?h:w;canvas.height=rotation%180?w:h;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(rotation*Math.PI/180);ctx.filter='grayscale(1) contrast(1.15)';ctx.drawImage(img,-w/2,-h/2,w,h);
 const {createWorker,PSM}=await import('tesseract.js');if(cancelled.current)return;
 const instance=await createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr',langPath:'/ocr',workerBlobURL:false,logger:m=>{if(alive.current&&!cancelled.current)setProgress(`${m.status} · ${Math.round((m.progress||0)*100)}%`);}});worker.current=instance;
 if(cancelled.current){await instance.terminate();return;}
 const original=document.createElement('canvas');original.width=rotation%180?img.height:img.width;original.height=rotation%180?img.width:img.height;const oc=original.getContext('2d')!;oc.translate(original.width/2,original.height/2);oc.rotate(rotation*Math.PI/180);oc.drawImage(img,-img.width/2,-img.height/2);
 await instance.setParameters({tessedit_pageseg_mode:PSM.SINGLE_BLOCK});
 const dailyResult=await readDailyGrid(oc.getImageData(0,0,original.width,original.height),async rect=>{if(cancelled.current)throw new Error('Cancelled');const cell=document.createElement('canvas');cell.width=rect.width*4;cell.height=rect.height*4;const cc=cell.getContext('2d')!;cc.fillStyle='#fff';cc.fillRect(0,0,cell.width,cell.height);cc.filter='grayscale(1)';cc.drawImage(original,rect.left,rect.top,rect.width,rect.height,0,0,cell.width,cell.height);return (await instance.recognize(cell)).data.text;},s=>{if(alive.current)setProgress(s);});
 if(dailyResult){if(!cancelled.current&&alive.current)setDaily(dailyResult);return;}
 await instance.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
 const {data}=await instance.recognize(canvas,{}, {text:true,blocks:true});
 if(!cancelled.current&&alive.current){setText(data.text);const words=data.blocks?.flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words)))??[];accept(parseMenuWords(words,data.text));}
 }catch(e){if(!cancelled.current&&alive.current)setError(e instanceof Error?e.message:'Could not read the image. Try a sharper photo or paste the menu text.');}
 finally{await worker.current?.terminate().catch(()=>{});worker.current=null;if(alive.current)setBusy(false);}
 }
 function edit(d:number,m:number,value:string){if(!result)return;const cells=result.cells.map((row,i)=>row.map((cell,j)=>i===d&&j===m?value:cell));setResult({...result,cells,found:cells.flat().filter(c=>c.trim()).length});setReviewed(false);}
 return <section className="scanner"><div className="section-line"><span className="pill">FREE · LOCAL OCR</span><ScanLine size={22}/></div><h2>Scan your mess menu</h2><p>Clear English JPG, PNG or WebP · up to 8 MB. MUJ daily menus and weekly timetables supported. For WhatsApp images, crop away chat borders and keep the full menu header and table. For PDFs, upload a screenshot or paste the text.</p>
 <button className="text-button" disabled={busy} onClick={()=>{setDaily(null);setPhoto('/sample-menu-ocr.png');setRotation(0);setText('');setResult(null);setReviewed(false);setError('');}}>Try generated test image (not campus data)</button>
 <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{const f=e.target.files?.[0];if(!f)return;setError('');if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>8*1024*1024){setError('Choose a JPG, PNG or WebP image under 8 MB.');return;}setPhoto(URL.createObjectURL(f));setRotation(0);setDaily(null);setResult(null);setText('');setReviewed(false);}}/>
 <button className="secondary" disabled={busy} onClick={()=>input.current?.click()}>Choose menu image</button>{photo&&<><div className="scan-image"><img src={photo} alt="Menu image selected for local OCR" style={{transform:`rotate(${rotation}deg)`,maxHeight:330,objectFit:'contain'}}/></div><button className="text-button" disabled={busy} onClick={()=>setRotation(v=>(v+90)%360)}>Rotate 90° · currently {rotation}°</button><button className="primary full" disabled={busy} onClick={scan}>{busy?<><LoaderCircle className="spin" size={17}/> Reading menu…</>:'Read this menu'}</button></>}
 {busy&&<div role="status"><p>{progress}</p><button className="text-button" onClick={()=>{cancelled.current=true;void worker.current?.terminate();setProgress('Cancelling…');}}>Cancel scan</button></div>}
 {error&&<p className="notice" role="alert">{error}</p>}
 <details open={!photo}><summary>Paste or correct extracted text</summary><p className="muted">Use labels such as Monday, Breakfast: Poha, Lunch: Dal and Dinner: Rajma on separate lines. Tab-separated or | separated tables with meal headers also work.</p><textarea aria-label="Menu text" value={text} disabled={busy} onChange={e=>setText(e.target.value)} placeholder={'Monday\nBreakfast: Poha, milk\nLunch: Dal, rice\nDinner: Rajma, roti'} maxLength={30000}/><button className="secondary" disabled={busy||!text.trim()} onClick={()=>accept(parseMenuText(text))}>Parse text</button></details>
 {daily&&<DailyMenuReview initial={daily} onApply={onDaily}/>}
 {result&&<div className="scan-review"><h3>{result.found} of 21 meal slots filled</h3><p className="muted">{result.method} · Review required</p>{result.warnings.filter(w=>!w.includes('meal slots')).map(w=><p className="muted" key={w}>{w}</p>)}{result.found<21&&<p className="muted">{21-result.found} slots remain blank. Fill missing meals before applying this week.</p>}<div className="review-days">{fullDays.map((d,i)=><button key={d} className={reviewDay===i?'active':''} onClick={()=>setReviewDay(i)}>{d.slice(0,3)}{result.cells[i].some(c=>!c.trim())?' · !':''}</button>)}</div><div className="scan-grid">{fullDays.map((d,i)=>i===reviewDay&&<fieldset key={d}><legend>{d}</legend>{mealNames.map((m,j)=><label key={m}>{m}<textarea aria-label={`${d} ${m}`} rows={2} value={result.cells[i][j]} onChange={e=>edit(i,j,e.target.value)} placeholder="Not detected — enter meal"/></label>)}</fieldset>)}</div><div className="section-line"><button className="secondary" disabled={reviewDay===0} onClick={()=>setReviewDay(d=>d-1)}>Previous day</button><button className="secondary" disabled={reviewDay===6} onClick={()=>setReviewDay(d=>d+1)}>Next day</button></div><label className="check-label"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/> I checked all meals against the original menu.</label><button className="primary full" disabled={!reviewed||result.found!==21} onClick={()=>onApply(result.cells.map(row=>row.map(name=>({name:name.trim(),protein:0,skip:false}))))}>Apply reviewed week</button><p className="muted">This replaces your saved week. Nutrition estimates stay optional and are not guessed from the image.</p></div>}
 <p className="muted">Images and OCR text stay in this browser. The OCR engine and English model are served locally—no cloud AI, account or paid API.</p></section>
}
