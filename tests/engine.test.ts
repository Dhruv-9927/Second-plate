import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog,defaultProfile,defaultMenu,eligible,plan,sufficiency,validateCart} from '../lib/engine';
test('allergies and vegan rules exclude incompatible foods',()=>{const p={...defaultProfile,diet:'Vegan',allergies:['Peanut','Soy']};assert.deepEqual(catalog.filter(i=>eligible(i,p)).map(i=>i.id),['chana']);});
test('planner respects remaining cap and daily allowance',()=>{for(let cap=0;cap<2000;cap+=13){const p={...defaultProfile,cap};const r=plan(p,defaultMenu[0],Math.max(0,cap-30));assert.ok(r.cost<=30&&r.cost<=cap/30);}});
test('skip changes sufficiency and scores never exceed 100',()=>{const r=plan(defaultProfile,defaultMenu[0].map(m=>({...m,skip:true})),0);assert.equal(r.base,0);assert.equal(sufficiency(100,60),100);});
test('checkout revalidates allergies and cap',()=>{assert.ok(validateCart([catalog[0]],{...defaultProfile,allergies:['Milk']},0));assert.ok(validateCart([catalog[0]],defaultProfile,1790));assert.equal(validateCart([catalog[0]],defaultProfile,0),null);});
