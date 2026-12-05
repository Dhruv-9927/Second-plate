import {Profile,Meal,plan,Item} from './engine';
export function weeklyPlan(profile:Profile,menu:Meal[][],spent:number){
 const allowance=Math.max(0,Math.min(profile.weeklyCap??Math.round(profile.cap*7/30),profile.cap-spent));let used=0;
 const rows=menu.map((meals,day)=>{const proposal=plan(profile,meals,spent+used);const items:Item[]=[];for(const item of proposal.items){if(used+item.price<=allowance){items.push(item);used+=item.price;}}return {day,items,cost:items.reduce((s,i)=>s+i.price,0),gap:proposal.gap,protein:items.reduce((s,i)=>s+i.protein,0)};});
 const shopping=new Map<string,{item:Item;quantity:number}>();for(const row of rows)for(const item of row.items){const existing=shopping.get(item.id);shopping.set(item.id,{item,quantity:(existing?.quantity??0)+1});}
 const plannedDays=rows.filter(r=>r.items.length).length;
 return {rows,allowance,total:used,plannedDays,shopping:[...shopping.values()],remaining:Math.max(0,profile.cap-spent-used)};
}
