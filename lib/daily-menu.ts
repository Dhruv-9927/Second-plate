export type DailyDish={name:string;portion:string;calories:string;allergens:string;section:string};
export type DailyMenu={date:string;meal:number;timing:string;dishes:DailyDish[]};
type Raster={width:number;height:number;data:Uint8ClampedArray|Uint8Array};
export type Rect={left:number;top:number;width:number;height:number};
function bands(values:number[]){const out:number[]=[];let group:number[]=[];for(const n of values){if(group.length&&n>group.at(-1)!+2){out.push(Math.round(group.reduce((a,b)=>a+b,0)/group.length));group=[];}group.push(n);}if(group.length)out.push(Math.round(group.reduce((a,b)=>a+b,0)/group.length));return out;}
// Detect actual printed rules, not fixed screenshot coordinates.
export function detectDailyGrid(image:Raster){const {width:w,height:h,data}=image;const dark=(x:number,y:number)=>{const i=(y*w+x)*4;return data[i]<210&&data[i+1]<210&&data[i+2]<210;};const ys:number[]=[],xs:number[]=[];for(let y=0;y<h;y++){let n=0;for(let x=0;x<w;x++)if(dark(x,y))n++;if(n>w*.7)ys.push(y);}for(let x=0;x<w;x++){let n=0;for(let y=0;y<h;y++)if(dark(x,y))n++;if(n>h*.55)xs.push(x);}const rows=bands(ys);let cols=bands(xs);if(cols[0]<w*.02)cols=cols.slice(1);if(cols.at(-1)!<w*.98)cols.push(w-1);if(cols.length===2)cols.unshift(0);return rows.length>=6&&(cols.length===3||cols.length===7)?{rows,cols}:null;}
const tidy=(s:string)=>s.replace(/[|]/g,' ').replace(/\s+/g,' ').trim();
export function dailyHeader(text:string):Omit<DailyMenu,'dishes'>{const m=text.match(/(\d{1,2})\s*[-/.]\s*([A-Za-z]{3,9}|\d{1,2})\s*[-/.]\s*(20\d{2})/);let date='';if(m){const month=/^\d+$/.test(m[2])?Number(m[2]):['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(m[2].slice(0,3).toLowerCase())+1;const candidate=`${m[3]}-${String(month).padStart(2,'0')}-${m[1].padStart(2,'0')}`;if(month>0&&month<=12&&!Number.isNaN(Date.parse(candidate+'T12:00:00Z'))&&new Date(candidate+'T12:00:00Z').toISOString().slice(0,10)===candidate)date=candidate;}return {date,meal:/breakfast/i.test(text)?0:/lunch/i.test(text)?1:/dinner|supper/i.test(text)?2:-1,timing:tidy(text.match(/TIMING[^\n]*/i)?.[0]??'')};}
export async function readDailyGrid(image:Raster,read:(r:Rect)=>Promise<string>,progress:(s:string)=>void=()=>{}) :Promise<DailyMenu|null>{const grid=detectDailyGrid(image);if(!grid)return null;const {rows,cols}=grid;
// A MUJ table has category, name, description, portion, calories, allergens.
if(cols.length===3){
const headerEnd=rows.find(y=>y>image.height*.12)??rows[0];
const header=await read({left:0,top:0,width:image.width,height:headerEnd});
if(!/menu|lunch|dinner|breakfast/i.test(header))return null;
const simple:DailyMenu={...dailyHeader(header),dishes:[]};
for(let i=0;i<rows.length-1;i++){
const top=rows[i]+2,height=rows[i+1]-top-1;if(top<headerEnd||height<6)continue;
progress(`Reading dish ${simple.dishes.length+1}`);
const category=tidy(await read({left:cols[0]+2,top,width:cols[1]-cols[0]-4,height}));
if(/guidelines|wastage|sharing|kindly|after finishing/i.test(category))break;
if(!/^(veg|non.?veg|dal|rice|bread|salad|beverages?|accompaniments?|dessert|breakfast|snacks?|soup|fruit|milk|curd|main|sweet)\b/i.test(category))continue;
const name=tidy(await read({left:cols[1]+2,top,width:cols[2]-cols[1]-4,height}));
if(name)simple.dishes.push({name,portion:'',calories:'',allergens:'',section:'Regular'});
}
return simple.dishes.length?simple:null;
}
if(cols.length!==7)return null;
const headerText=await read({left:0,top:0,width:image.width,height:rows.find(y=>y>image.height*.04)??rows[0]});if(!/menu|lunch|dinner|breakfast/i.test(headerText))return null;
const result:DailyMenu={...dailyHeader(headerText),dishes:[]};let section='Regular';
for(let i=0;i<rows.length-1;i++){const top=rows[i]+2,height=rows[i+1]-top-1;if(height<8)continue;progress(`Reading table row ${i+1} of ${rows.length-1}`);const crop=(a:number,b:number)=>({left:cols[a]+2,top,width:cols[b]-cols[a]-4,height});if(height<20){const band=tidy(await read({left:cols[0]+2,top,width:cols.at(-1)!-cols[0]-4,height}));if(/jain|no onion/i.test(band))section='Jain (no onion, no garlic)';continue;}const name=tidy(await read(crop(1,2)));
if(/jain|no onion|no garlic/i.test(name)){section='Jain (no onion, no garlic)';continue;}
if(!name||/menu name|please|wastage|sharing|food counter/i.test(name))continue;
// Full-width section bands have no vertical rules through their centre.
const y=Math.floor(top+height/2),ix=(y*image.width+cols[2])*4;
if(image.data[ix]>155||image.data[ix+1]>155||image.data[ix+2]>155){const band=tidy(await read({left:cols[0]+2,top,width:cols.at(-1)!-cols[0]-4,height}));if(/jain/i.test(band))section='Jain (no onion, no garlic)';continue;}
const portion=tidy(await read(crop(3,4))),calories=tidy(await read(crop(4,5))),allergens=tidy(await read(crop(5,6)));
result.dishes.push({name,portion,calories,allergens,section});}
return result.dishes.length?result:null;}
