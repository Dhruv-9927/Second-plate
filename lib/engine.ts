export type Profile={diet:string;allergies:string[];cap:number;target:number;address:string;noCook:boolean;equipment?:string[];weeklyCap?:number};
export type Item={id:string;name:string;unit:string;price:number;protein:number;diet:string;allergens:string[];ready:boolean;channel:string;equipment?:string[]};
export const catalog:Item[]=[
{id:'curd',name:'Plain Greek yogurt',unit:'200 g · single serve',price:55,protein:16,diet:'Vegetarian',allergens:['Milk'],ready:true,channel:'Instamart'},
{id:'chana',name:'Roasted chana',unit:'50 g · snack pack',price:20,protein:10,diet:'Vegan',allergens:[],ready:true,channel:'Instamart'},
{id:'milk',name:'Toned milk',unit:'250 ml · ready to drink',price:22,protein:8,diet:'Vegetarian',allergens:['Milk'],ready:true,channel:'Instamart'},
{id:'soy',name:'Unsweetened soy drink',unit:'250 ml · ready to drink',price:45,protein:7,diet:'Vegan',allergens:['Soy'],ready:true,channel:'Instamart'},
{id:'eggs',name:'Boiled egg duo',unit:'2 eggs · prepared',price:45,protein:12,diet:'Eggetarian',allergens:['Egg'],ready:true,channel:'Food'},
{id:'bowl',name:'Paneer & lentil bowl',unit:'1 bowl · prepared',price:129,protein:24,diet:'Vegetarian',allergens:['Milk'],ready:true,channel:'Food'},
{id:'peanut',name:'Roasted peanuts',unit:'40 g · snack pack',price:25,protein:10,diet:'Vegan',allergens:['Peanut'],ready:true,channel:'Instamart'}];
export const defaultProfile:Profile={diet:'Vegetarian',allergies:[],cap:1800,target:60,address:'MUJ · Hostel B1, main gate',noCook:true};
export const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export type Meal={sourceDate?:string;sourceSection?:string;timing?:string;sourceDishes?:import('./daily-menu').DailyDish[];name:string;protein:number;skip:boolean;status?:'planned'|'ate'|'skipped'|'other';portion?:number;reason?:string;replacement?:string;rating?:string};
export const defaultMenu:Meal[][]=days.map((_,i)=>[{name:['Poha, tea','Idli, sambar','Aloo paratha, curd','Upma, tea','Poha, milk','Dosa, sambar','Puri, aloo'][i],protein:[7,10,12,6,10,10,7][i],skip:false},{name:'Dal, rice, roti & sabzi',protein:19,skip:false},{name:['Rajma, rice & roti','Dal, roti & sabzi','Aloo gobi, dal & roti','Chole, rice & salad','Paneer, roti & rice','Dal, rice & sabzi','Rajma, rice & roti'][i],protein:[21,18,17,20,24,18,21][i],skip:false}]);
export function eligible(item:Item,p:Profile){return (!item.equipment?.length||item.equipment.every(e=>(p.equipment??[]).includes(e)))&&!(p.noCook&&!item.ready)&&!item.allergens.some(a=>p.allergies.includes(a))&&(p.diet==='Eggetarian'||p.diet===item.diet||item.diet==='Vegan');}
export function sufficiency(protein:number,target:number){return Math.min(100,Math.max(0,Math.round(protein/Math.max(1,target)*100)));}
export function plan(p:Profile,meals:Meal[],spent:number,channel='Instamart'){
 const base=meals.reduce((s,m)=>s+(m.skip||m.status==='other'?0:m.protein*(m.portion??1)),0),gap=Math.max(0,p.target-base),budget=Math.max(0,Math.min(p.cap/30,p.cap-spent));
 const options=catalog.filter(i=>eligible(i,p)&&i.channel===channel).sort((a,b)=>a.price/a.protein-b.price/b.protein);
 const items:Item[]=[];let cost=0,protein=0;
 for(const item of options){if(protein>=gap)break;if(cost+item.price<=budget){items.push(item);cost+=item.price;protein+=item.protein;}}
 return {items,cost,protein,base,gap,budget};
}
export function validateCart(items:Item[],p:Profile,spent:number){if(!items.length)return 'Choose at least one top-up.';if(items.some(i=>!eligible(i,p)))return 'An item conflicts with your dietary preferences.';if(items.reduce((s,i)=>s+i.price,0)+spent>p.cap)return 'This order exceeds your monthly cap.';return null;}
