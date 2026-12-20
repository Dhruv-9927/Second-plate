import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dailyHeader,detectDailyGrid} from '../lib/daily-menu';
test('daily header finds explicit date and meal without assuming today',()=>{assert.equal(dailyHeader('LUNCH MENU 06-Dec-2026').date,'2026-12-06');assert.equal(dailyHeader('LUNCH MENU 06-Dec-2026').meal,1);assert.equal(dailyHeader('DINNER MENU').date,'');assert.equal(dailyHeader('MENU').meal,-1);});
test('invalid calendar dates require correction',()=>{for(const s of ['31-Feb-2026','99-Dec-2026','01-XXX-2026'])assert.equal(dailyHeader(s).date,'');});
test('a blank image cannot invent a daily table',()=>{assert.equal(detectDailyGrid({width:100,height:100,data:new Uint8Array(40000).fill(255)}),null);});
