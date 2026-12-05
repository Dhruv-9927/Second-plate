export const fullDays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const mealNames=['Breakfast','Lunch','Dinner'];
export type OCRWord={text:string;confidence:number;bbox:{x0:number;y0:number;x1:number;y1:number}};
export type ParsedMenu={cells:string[][];method:string;warnings:string[];found:number};
const dayPattern=/\b(monday|mon|tuesday|tues?|wednesday|wed|thursday|thurs?|thu|friday|fri|saturday|sat|sunday|sun)\b/i;
const mealPattern=/\b(breakfast|lunch|dinner|supper|snacks?|tea\s+time)\b/i;
export function dayIndex(text:string){const match=text.match(dayPattern);return match?fullDays.findIndex(d=>d.toLowerCase().startsWith(match[1].toLowerCase().slice(0,3))):-1;}
function mealIndex(text:string){const s=text.toLowerCase();return /breakfast/.test(s)?0:/lunch/.test(s)?1:/dinner|supper/.test(s)?2:-1;}
function empty(){return fullDays.map(()=>mealNames.map(()=>''));}
function finish(cells:string[][],method:string,warnings:string[]=[]):ParsedMenu{const found=cells.flat().filter(Boolean).length;return {cells,method,found,warnings:[...warnings,...(found<21?[`${21-found} meal slots could not be read. Fill these manually; nothing has been invented.`]:[]),'Check every meal against the original. Nutrition is not extracted from a menu.']};}
const clean=(s:string)=>s.replace(/^[\s:|;–—-]+|[\s|;]+$/g,'').replace(/[ \t]+/g,' ').trim();
export function parseMenuText(text:string):ParsedMenu{
 const cells=empty();let day=-1,meal=-1;const warnings:string[]=[];
 const lines=text.replace(/\r/g,'').split('\n');
 // Explicit delimited tables: column order comes from the header, never assumed.
 let columns:number[]=[];
 for(const line of lines){const parts=line.split(/\t|\|/).map(clean).filter(Boolean);if(parts.length>=4&&parts.filter(p=>mealIndex(p)>=0).length===3){columns=parts.slice(1).map(mealIndex);continue;}
 if(columns.length&&parts.length===columns.length+1&&dayIndex(parts[0])>=0){const d=dayIndex(parts[0]);columns.forEach((m,i)=>{if(m>=0)cells[d][m]=parts[i+1];});continue;}
 const d=line.match(new RegExp('^\\s*'+dayPattern.source,'i'));
 let rest=line;
 if(d){day=dayIndex(d[0]);meal=-1;rest=line.slice(d[0].length);}
 if(day<0)continue;
 const markers=[...rest.matchAll(new RegExp(mealPattern.source,'gi'))];
 if(markers.length){markers.forEach((marker,i)=>{meal=mealIndex(marker[0]);const value=clean(rest.slice(marker.index!+marker[0].length,markers[i+1]?.index??rest.length));if(meal>=0&&value)cells[day][meal]=clean([cells[day][meal],value].filter(Boolean).join(', '));});}
 else if(meal>=0&&clean(rest))cells[day][meal]=clean([cells[day][meal],clean(rest)].filter(Boolean).join(', '));
 }
 return finish(cells,'Labeled text',warnings);
}
function wordText(words:OCRWord[]){const sorted=[...words].sort((a,b)=>a.bbox.y0-b.bbox.y0);const lines:OCRWord[][]=[];for(const w of sorted){const line=lines.find(l=>Math.abs(l[0].bbox.y0-w.bbox.y0)<Math.max(8,(w.bbox.y1-w.bbox.y0)*.6));if(line)line.push(w);else lines.push([w]);}return lines.map(l=>l.sort((a,b)=>a.bbox.x0-b.bbox.x0).map(w=>w.text).join(' ')).join(', ');}
export function parseMenuWords(words:OCRWord[],text:string):ParsedMenu{
 const dayWords=words.filter(w=>new RegExp('^'+dayPattern.source+'[.:]?$','i').test(w.text.trim()));
 const meals=words.filter(w=>/^(breakfast|lunch|dinner|supper)[.:]?$/i.test(w.text.trim()));
 if(dayWords.length<2||new Set(meals.map(w=>mealIndex(w.text))).size!==3)return parseMenuText(text);
 // Ambiguous duplicated headings are left for explicit text/manual review.
 if(new Set(dayWords.map(w=>dayIndex(w.text))).size!==dayWords.length||meals.length!==3)return parseMenuText(text);
 const spread=(a:OCRWord[],axis:'x0'|'y0')=>Math.max(...a.map(w=>w.bbox[axis]))-Math.min(...a.map(w=>w.bbox[axis]));
 const dayAxis=spread(dayWords,'y0')>spread(dayWords,'x0')?'y0':'x0';const mealAxis=dayAxis==='y0'?'x0':'y0';
 if(spread(meals,mealAxis)<80)return parseMenuText(text);
 const rows=[...dayWords].sort((a,b)=>a.bbox[dayAxis]-b.bbox[dayAxis]);
 const cols=[...meals].sort((a,b)=>a.bbox[mealAxis]-b.bbox[mealAxis]);
 const cells=empty();const buckets:OCRWord[][][]=fullDays.map(()=>mealNames.map(()=>[]));
 const anchorSet=new Set([...rows,...cols]);
 for(const w of words){if(anchorSet.has(w)||!/[a-z0-9]/i.test(w.text))continue;const a=w.bbox[dayAxis],b=w.bbox[mealAxis];let row=-1,col=-1;rows.forEach((r,i)=>{if(a>=r.bbox[dayAxis]-8)row=i;});cols.forEach((c,i)=>{if(b>=c.bbox[mealAxis]-12)col=i;});if(row<0||col<0)continue;
 // Only accept cells below/right of their headings and near the table extent.
 const rowSpacing=rows.length>1?(rows.at(-1)!.bbox[dayAxis]-rows[0].bbox[dayAxis])/(rows.length-1):100;
 if(a>rows.at(-1)!.bbox[dayAxis]+rowSpacing*.85)continue;
 if(/^(note|note:|disclaimer|timings?)$/i.test(w.text))continue;
 buckets[dayIndex(rows[row].text)][mealIndex(cols[col].text)].push(w);
 }
 buckets.forEach((row,d)=>row.forEach((ws,m)=>{cells[d][m]=clean(wordText(ws));}));
 const grid=finish(cells,dayAxis==='y0'?'Table: days in rows':'Table: days in columns',words.some(w=>w.confidence<60)?['Some OCR words have low confidence. Check spelling and column placement carefully.']:[]);
 const plain=parseMenuText(text);return grid.found>=plain.found?grid:plain;
}
