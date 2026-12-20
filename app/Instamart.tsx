'use client';
import {useState,useEffect} from 'react';
export default function Instamart(){
 const [connected,setConnected]=useState(false),[busy,setBusy]=useState(true),[message,setMessage]=useState('');
 const [addresses,setAddresses]=useState<{id:string;addressLine:string}[]>([]),[addressId,select]=useState(''),[query,change]=useState('curd');
 const [items,setItems]=useState<{id:string;name:string;pack:string;price:number}[]>([]);
 async function request(action:string){
 setBusy(true);setMessage('');setItems([]);
 try{
 const res=await fetch('/api/swiggy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,addressId,query})});
 const data=await res.json();
 if(res.status===401)setConnected(false);
 if(!res.ok)throw Error(data.message||'Try again.');
 if(action==='logout'){setConnected(false);setAddresses([]);select('');}
 if(data.addresses){setAddresses(data.addresses);if(!data.addresses.length)setMessage('Add a delivery address in Swiggy first.');}
 if(data.items){setItems(data.items);if(!data.items.length)setMessage('No available packs found for this address.');}
 }catch(e){setMessage(e instanceof Error?e.message:'Unable to connect.');}finally{setBusy(false);}
 }
 useEffect(()=>{fetch('/api/swiggy').then(r=>r.json()).then(d=>{setConnected(d.connected);if(!d.configured)setMessage('Sign-in is unavailable.');else if(location.search.includes('swiggy=registration-failed'))setMessage('Could not register with Swiggy. Check your internet connection and retry.');else if(location.search.includes('swiggy=failed'))setMessage('Sign-in was interrupted. Try again.');}).catch(()=>setMessage('Connection unavailable.')).finally(()=>setBusy(false));},[]);
 return <details className="optional-nutrition market" open={connected||!!message}><summary>Check Instamart prices <span>Live search</span></summary>
 <div className="market-body"><p>Compare available packs at your Swiggy address. Checkout and delivery in Second Plate are simulated.</p>
 {busy?<p role="status">Connecting…</p>:!connected?<a className="primary" href="/api/swiggy?login=1">Connect Swiggy</a>:<>
 {!addresses.length?<button className="secondary" onClick={()=>request('addresses')}>Load my Swiggy addresses</button>:<form onSubmit={e=>{e.preventDefault();void request('search');}}>
 <label>Delivery address<select required value={addressId} onChange={e=>{select(e.target.value);setItems([]);}}><option value="">Choose an address</option>{addresses.map(a=><option key={a.id} value={a.id}>{a.addressLine}</option>)}</select></label>
 <label>Search Instamart<input maxLength={80} required value={query} onChange={e=>{change(e.target.value);setItems([]);}}/></label>
 <button className="primary" disabled={!addressId||!query.trim()}>Check prices</button></form>}
 {items.map(i=><div className="section-line" key={i.id}><span>{i.name} · {i.pack}</span><strong>₹{i.price}</strong></div>)}
 <button className="text-button disconnect" onClick={()=>request('logout')}>Disconnect Swiggy</button></>}
 {message&&<p role="status">{message}</p>}</div></details>
}
