import test from 'node:test';
import assert from 'node:assert/strict';
import {issueCsrf,checkCsrf,totpCounter,digest,safeMatch} from '../src/lib/security-crypto.ts';
import {bakuDate} from '../src/lib/dates.ts';
test('CSRF signature binds a token to its session and rejects forgery',()=>{
 const token=issueCsrf('session-a');assert.equal(checkCsrf(token,'session-a'),true);assert.equal(checkCsrf(token,'session-b'),false);
 assert.equal(checkCsrf(token.replace(/.$/,'x'),'session-a'),false);assert.equal(checkCsrf('','session-a'),false);assert.equal(checkCsrf('123.invalid.invalid',''),false);
});
test('CSRF tokens expire and future timestamps fail',()=>{const old=Date.now;try{Date.now=()=>1700000000000;const token=issueCsrf('a');Date.now=()=>1700003600001;assert.equal(checkCsrf(token,'a'),false);Date.now=()=>1699999999999;assert.equal(checkCsrf(token,'a'),false)}finally{Date.now=old}});
test('TOTP matches RFC 6238 SHA-1 test vector, reduced to 6 digits',()=>{const secret='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';assert.equal(totpCounter(secret,'287082',59000),1);assert.equal(totpCounter(secret,'287082',180000),null);assert.equal(totpCounter(secret,'000000',59000),null);assert.equal(totpCounter('bad!','287082',59000),null)});
test('hashes and constant-time comparisons',()=>{assert.equal(digest('token').length,64);assert.equal(safeMatch('same','same'),true);assert.equal(safeMatch('same','sam'),false)});
test('Baku date parser rejects rollover dates and invalid hours',()=>{
 assert.equal(bakuDate('2028-02-29',12).toISOString(),'2028-02-29T08:00:00.000Z');
 for(const [d,h]of [['2027-02-29',12],['2026-13-01',12],['2026-02-30',12],['2026-01-01',24],['2026-01-01',1.5],['2026-1-01',12]])assert.ok(Number.isNaN(bakuDate(d,h).getTime()));
});

import {publicCar} from '../src/lib/public-car.ts';
test('Public car projection masks internal rented state and preserves catalog details',()=>{const c={slug:'test-car',name:'Test Car',make:'Test',model:'Car',category:'SUV',tags:'["SUV"]',daily:100,weekly:null,monthly:2000,seats:5,doors:4,transmission:'AUTOMATIC',ac:true,images:'["/cars/test.webp"]',status:'rented'};const p=publicCar(c);assert.equal(p.status,'available');assert.equal(p.busyUntil,null);assert.equal(p.daily,100);assert.equal(p.weekly,null);assert.equal(p.id,c.slug);assert.deepEqual(p.images,['/cars/test.webp']);assert.equal(c.status,'rented')});
