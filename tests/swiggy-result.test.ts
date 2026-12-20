import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readPayload} from '../lib/swiggy-result';
test('accept envelope, direct result and JSON blocks after a summary',()=>{
 const data={addresses:[{id:'A',addressLine:'Gate'}]};
 for(const result of [{structuredContent:{data}},{structuredContent:data},{structuredContent:{},content:[{type:'text',text:'Summary'},{type:'text',text:JSON.stringify({data})}]}])assert.deepEqual(readPayload(result)?.data,data);
});
test('reject errors and distinguish missing from empty results',()=>{
 assert.equal(readPayload({structuredContent:{success:false,data:{addresses:[]}}})?.success,false);
 assert.equal(readPayload({content:[{type:'text',text:'Unavailable'}]}),undefined);
 assert.deepEqual(readPayload({structuredContent:{products:[]}})?.data?.products,[]);
});
