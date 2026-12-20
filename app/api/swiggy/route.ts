import {readPayload} from '../../../lib/swiggy-result';
import {NextRequest,NextResponse} from 'next/server';
import {randomBytes,createHash} from 'node:crypto';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const configuredId=process.env.SWIGGY_CLIENT_ID?.trim();
function appOrigin(req:NextRequest){
 const host=req.headers.get('host')||'';
 if(!process.env.APP_ORIGIN&&!configuredId&&/^(localhost|127\.0\.0\.1):[0-9]{1,5}$/.test(host))return 'http://'+host;
 return process.env.APP_ORIGIN||'http://127.0.0.1:3000';
}
const registrations=new Map<string,Promise<string>>();
function localClient(uri:string){
 const previous=registrations.get(uri);
 if(previous)return previous;
 const pending=fetch('https://mcp.swiggy.com/auth/register',{
  method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(12000),
  body:JSON.stringify({client_name:'Second Plate',redirect_uris:[uri],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none'})
 }).then(async response=>{
  if(!response.ok)throw Error();
  const data=await response.json();
  if(typeof data.client_id!=='string'||!data.client_id)throw Error();
  return data.client_id as string;
 }).catch(error=>{registrations.delete(uri);throw error});
 registrations.set(uri,pending);
 return pending;
}
const random=()=>randomBytes(32).toString('base64url');
type Session={clientId?:string;expires:number;token?:string;state?:string;verifier?:string};
const sessions=new Map<string,Session>();
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
function save(response:NextResponse,session:Session){
 const id=random();
 sessions.set(id,session);
 response.cookies.set('sp_session',id,{httpOnly:true,sameSite:'lax',secure:process.env.APP_ORIGIN?.startsWith('https:')??false,path:'/api/swiggy',maxAge:Math.floor((session.expires-Date.now())/1000)});
 return response;
}
export async function GET(req:NextRequest){
 const origin=appOrigin(req);
 const redirect_uri=origin+'/api/swiggy';
 const local=/^http:\/\/(localhost|127\.0\.0\.1):[0-9]{1,5}$/.test(origin);
 for(const [key,s] of sessions)if(s.expires<=Date.now())sessions.delete(key);
 const id=req.cookies.get('sp_session')?.value||'';
 const session=sessions.get(id);
 const params=req.nextUrl.searchParams;
 if(params.has('login')){
 if(req.headers.get('host')!==new URL(origin).host)return NextResponse.redirect(redirect_uri+'?login=1');
 let client_id=configuredId;
 if(!client_id&&local){
  try{client_id=await localClient(redirect_uri);}
  catch{return NextResponse.redirect(origin+'/?swiggy=registration-failed');}
 }
 if(!client_id)return NextResponse.redirect(origin+'/?swiggy=failed');
 const verifier=random(),state=random();
 const url=new URL('https://mcp.swiggy.com/auth/authorize');
 url.search=new URLSearchParams({client_id,redirect_uri,state,response_type:'code',scope:'mcp:tools',code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')}).toString();
 return save(NextResponse.redirect(url),{state,verifier,clientId:client_id,expires:Date.now()+600000});
 }
 if(params.has('code')||params.has('error')){
 const failed=()=>NextResponse.redirect(origin+'/?swiggy=failed');
 const client_id=session?.clientId;
 if(!client_id||!session?.verifier||session.state!==params.get('state')||!params.get('code'))return failed();
 sessions.delete(id);
 try{
 const response=await fetch('https://mcp.swiggy.com/auth/token',{method:'POST',body:new URLSearchParams({client_id,redirect_uri,grant_type:'authorization_code',code:params.get('code')!,code_verifier:session.verifier}),signal:AbortSignal.timeout(15000)});
 const data=await response.json();
 if(!response.ok||!data.access_token)return failed();
 return save(NextResponse.redirect(origin+'/?swiggy=connected'),{token:data.access_token,expires:Date.now()+Math.min(Number(data.expires_in)||3600,3600)*1000});
 }catch{return failed();}
 }
 return json({connected:!!session?.token,configured:!!configuredId||local});
}
export async function POST(req:NextRequest){
 if(req.headers.get('origin')!==appOrigin(req))return json({},403);
 const id=req.cookies.get('sp_session')?.value||'';
 const session=sessions.get(id);
 if(!session?.token||session.expires<=Date.now())return json({message:'Sign in to Swiggy again.'},401);
 const body=await req.json().catch(()=>null);
 if(body?.action==='logout'){sessions.delete(id);return json({connected:false});}
 const search=body?.action==='search';
 if(search?(typeof body.query!=='string'||!body.query.trim()||body.query.length>80||typeof body.addressId!=='string'||!body.addressId):body?.action!=='addresses')return json({},400);
 const client=new Client({name:'second-plate',version:'1.0.0'});
 try{
 await client.connect(new StreamableHTTPClientTransport(new URL('https://mcp.swiggy.com/im'),{requestInit:{headers:{Authorization:'Bearer '+session.token}}}),{timeout:12000});
 const result=await client.callTool(search?{name:'search_products',arguments:{query:body.query.trim(),addressId:body.addressId}}:{name:'get_addresses',arguments:{page:1,pageSize:10}},undefined,{timeout:15000});
 const payload=readPayload(result);
 if(result.isError||payload?.success===false)return json({message:'Swiggy declined the request. Please reconnect your account.'},502);
 if(!payload?.data)return json({message:'Swiggy returned an unreadable result. Try again shortly.'},502);
 if(!search&&payload.data.addresses)return json({addresses:payload.data.addresses.map(({id,addressLine})=>({id,addressLine}))});
 if(search&&payload.data.products)return json({items:payload.data.products.flatMap(p=>p.variations.filter(v=>v.isInStockAndAvailable).map(v=>({id:v.skuId,name:p.displayName,pack:v.quantityDescription,price:v.price.offerPrice}))).slice(0,12)});
 return json({message:'Swiggy returned an unexpected '+(search?'product':'address')+' format.'},502);
 }catch(error){
 if(error instanceof Error&&/401|unauthorized|invalid.token/i.test(error.message)){sessions.delete(id);return json({message:'Your Swiggy session expired. Please reconnect.'},401);}
 return json({message:'Could not reach Instamart. Please retry shortly.'},502);}
 finally{await client.close().catch(()=>{});}
}
