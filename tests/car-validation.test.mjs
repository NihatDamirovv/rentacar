import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCarQuery,validCarInput} from '../src/server/cars/validation.ts';
test('Catalogue query rejects unbounded and ambiguous pagination/filter inputs',()=>{
 for(const query of ['limit=101','page=0','limit=-1','page=1.5','page=1&page=2','sort=DROP','category=NO','minPrice=200&maxPrice=100','q='+ 'a'.repeat(101)])assert.throws(()=>parseCarQuery(new URLSearchParams(query)));
 const q=parseCarQuery(new URLSearchParams('category=SUV&sort=priceDesc&page=2&limit=10&minPrice=90'));
 assert.equal(q.limit,10);assert.equal(q.category,'SUV');assert.equal(q.page,2);assert.equal(q.minPrice,90);
});
test('Admin writes reject missing/invalid prices and untrusted media URLs',()=>{
 const valid={name:'Test car',daily:100,seats:5,doors:4,category:'SUV',tags:['SUV'],transmission:'AUTOMATIC',images:['/cars/test.webp']};
 assert.equal(validCarInput(valid),true);
 for(const patch of [{daily:undefined},{daily:0},{daily:-1},{daily:1.5},{daily:'100'},{seats:0},{doors:9},{active:'false'},{category:'BAD'},{tags:['BAD']},{images:[]},{images:['https://evil.invalid/image.png']},{images:['/cars/../../secret.png']}])assert.equal(validCarInput({...valid,...patch}),false,JSON.stringify(patch));
});
