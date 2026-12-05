import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
export async function GET(){
 const token=process.env.SWIGGY_ACCESS_TOKEN;
 if(!token)return Response.json({connected:false,mode:'demo',message:'No Swiggy credentials configured. All shopping is simulated.'});
 const client=new Client({name:'second-plate',version:'0.1.0'});
 try{await client.connect(new StreamableHTTPClientTransport(new URL('https://mcp.swiggy.com/im'),{requestInit:{headers:{Authorization:`Bearer ${token}`}}}));const result=await client.listTools();return Response.json({connected:true,mode:'discovery-only',tools:result.tools.map(t=>t.name),message:'Live tool discovery connected. Prototype orders remain simulated.'});}
 catch{return Response.json({connected:false,mode:'demo',message:'Swiggy connection unavailable. Check credentials; demo remains available.'},{status:502});}finally{await client.close().catch(()=>{});}
}
