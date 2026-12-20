type Payload={success?:boolean;data?:{addresses?:{id:string;addressLine:string}[];products?:{displayName:string;variations:{skuId:string;quantityDescription:string;price:{offerPrice:number};isInStockAndAvailable:boolean}[]}[]}};

export function readPayload(result:Record<string,unknown>):Payload|undefined{
 const candidates=[result.structuredContent];
 if(Array.isArray(result.content))for(const block of result.content){
  if(block?.type==='text'&&typeof block.text==='string'){
   try{candidates.push(JSON.parse(block.text))}catch{/* Human-readable summaries are not data. */}
  }
 }
 for(const value of candidates){
  if(!value||typeof value!=='object')continue;
  const envelope=value as Payload;
  if(envelope.success===false)return envelope;
  for(const data of [envelope.data,value] as Payload['data'][]){
   if(Array.isArray(data?.addresses)||Array.isArray(data?.products))return {data};
  }
 }
}
