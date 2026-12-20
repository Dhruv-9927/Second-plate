import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dailyHeader,detectDailyGrid} from '../lib/daily-menu';
test('daily header finds explicit date and meal without assuming today',()=>{assert.equal(dailyHeader('LUNCH MENU 06-Dec-2026').date,'2026-12-06');assert.equal(dailyHeader('LUNCH MENU 06-Dec-2026').meal,1);assert.equal(dailyHeader('DINNER MENU').date,'');assert.equal(dailyHeader('MENU').meal,-1);});
test('invalid calendar dates require correction',()=>{for(const s of ['31-Feb-2026','99-Dec-2026','01-XXX-2026'])assert.equal(dailyHeader(s).date,'');});
test('a blank image cannot invent a daily table',()=>{assert.equal(detectDailyGrid({width:100,height:100,data:new Uint8Array(40000).fill(255)}),null);});

test('low contrast JPEG-style rules remain detectable against tinted cells',()=>{
 const width=200,height=160,data=new Uint8Array(width*height*4).fill(255);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const level=(x===130||y%20===10)?220:255;
  data.fill(level,(y*width+x)*4,(y*width+x)*4+3);
 }
 assert.deepEqual(detectDailyGrid({data,width,height})?.cols,[0,130,199]);
});
