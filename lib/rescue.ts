import {catalog,eligible,Item,Profile} from './engine';
export type PantryEntry={id:string;productId:string;servings:number;opened:boolean;expires:string;openedUseBy:string;storageConfirmed:boolean};
export const pantryFoods:Item[]=[...catalog.filter(i=>['milk','curd','chana','peanut','soy'].includes(i.id)),{id:'banana',name:'Banana',unit:'1 medium fruit',price:10,protein:1,diet:'Vegan',allergens:[],ready:true,channel:'Instamart'}];
export function todayISO(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
export function useBy(entry:PantryEntry){return entry.opened&&entry.openedUseBy?[entry.expires,entry.openedUseBy].sort()[0]:entry.expires;}
export function pantryStatus(entry:PantryEntry,p:Profile,today:string){
 const food=pantryFoods.find(i=>i.id===entry.productId);
 if(!food||!eligible(food,p))return 'Does not fit your preferences';
 if(entry.servings<=0)return 'Used up';
 if(!entry.expires||!/^\d{4}-\d{2}-\d{2}$/.test(entry.expires))return 'Add a use-by date';
 if(entry.opened&&!entry.openedUseBy)return 'Add opened-pack use-by date';
 if(useBy(entry)<today)return 'Past your use-by date';
 if(!entry.storageConfirmed)return 'Confirm storage before using';
 return useBy(entry)===today?'Use today':'Ready to use';
}
export function rescuePlan(p:Profile,pantry:PantryEntry[],spent:number,target:number,minutes:number,limit:number,today:string){
 const owned:{entryId:string;food:Item;servings:number}[]=[];let protein=0;
 const usable=pantry.filter(e=>['Use today','Ready to use'].includes(pantryStatus(e,p,today))).sort((a,b)=>useBy(a).localeCompare(useBy(b))||Number(b.opened)-Number(a.opened));
 for(const entry of usable){if(protein>=target)break;const food=pantryFoods.find(i=>i.id===entry.productId)!;const servings=Math.min(entry.servings,2,Math.max(1,Math.ceil((target-protein)/food.protein)));owned.push({entryId:entry.id,food,servings});protein+=food.protein*servings;}
 const budget=Math.max(0,Math.min(limit,p.cap-spent));
 const service='Instamart',eta=25;
 const buy:Item[]=[];let cost=0,extra=0;
 if(minutes>=eta){for(const item of catalog.filter(i=>i.channel===service&&eligible(i,p)&&i.ready&&!owned.some(o=>o.food.id===i.id)).sort((a,b)=>a.price/a.protein-b.price/b.protein)){if(protein+extra>=target)break;if(cost+item.price<=budget){buy.push(item);cost+=item.price;extra+=item.protein;}}}
 return {owned,protein,buy,cost,extra,budget,eta,service,remaining:Math.max(0,target-protein-extra)};
}
