// Run ONLY against an isolated staging database. Creates a booking and changes one car's internal status.
import assert from 'node:assert/strict';
if(process.env.ALLOW_TEST_MUTATIONS!=='1')throw Error('Set ALLOW_TEST_MUTATIONS=1 only for an isolated test database');
const base=process.env.TEST_URL||'http://localhost:3000';
const cookies=new Map();
async function request(path,method='GET',body,csrf=true){
 const headers={Cookie:[...cookies].map(([k,v])=>`${k}=${v}`).join('; '),Origin:base};
 if(method!=='GET'&&csrf){const r=await request('/api/csrf');headers['X-CSRF-Token']=(await r.json()).token;headers.Cookie=[...cookies].map(([k,v])=>`${k}=${v}`).join('; ')}
 if(body)headers['Content-Type']='application/json';
 const r=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined,redirect:'manual'});
 for(const c of r.headers.getSetCookie()){const pair=c.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1))}return r;
}
assert.equal((await request('/api/reservations','POST',{},false)).status,403);
assert.equal((await request('/api/rentplatform/cars')).status,403);
const login=await request('/api/rentplatform/login','POST',{username:process.env.ADMIN_USERNAME,password:process.env.ADMIN_PASSWORD,totp:process.env.TEST_TOTP||''});assert.equal(login.status,200,await login.text());
const adminCars=(await (await request('/api/rentplatform/cars')).json()).cars;const car=adminCars.find(c=>c.active);assert.ok(car);
const original=car.status;
const draft={name:'QA temporary car',make:'QA',model:'Temporary',category:'SUV',tags:['SUV'],daily:100,weekly:null,monthly:null,seats:5,doors:4,transmission:'AUTOMATIC',ac:true,status:'available',images:JSON.parse(JSON.stringify(car.images)),active:true,sortOrder:9999};
assert.equal((await request('/api/rentplatform/cars','POST',{...draft,daily:'100'})).status,400);
const created=await request('/api/rentplatform/cars','POST',draft);assert.equal(created.status,200,await created.clone().text());const temporary=(await created.json()).car;
try{
 assert.equal((await request('/api/rentplatform/cars','PATCH',{...draft,id:temporary.id,daily:110,active:false})).status,200);
 assert.equal((await request('/api/cars/'+temporary.slug)).status,404);
}finally{assert.equal((await request('/api/rentplatform/cars?id='+temporary.id,'DELETE')).status,200)}
try{
 const toggle=await request('/api/rentplatform/cars','PATCH',{id:car.id,statusOnly:true,status:'rented'});assert.equal(toggle.status,200);
 assert.equal((await (await request('/api/cars')).json()).cars.find(c=>c.id===car.slug).status,'available');
 const adminCookies=new Map(cookies);cookies.clear();
 const date=new Date(Date.now()+45*86400000).toISOString().slice(0,10);
 const booked=await request('/api/reservations','POST',{carId:car.slug,date,hour:12,days:1,name:'Test',surname:'Reservation',phone:'+994500000001',website:''});assert.equal(booked.status,200,await booked.clone().text());const code=(await booked.json()).code;
 const publicCars=(await (await request('/api/cars')).json()).cars;assert.equal(publicCars.length,adminCars.filter(c=>c.active).length);assert.equal(publicCars.find(c=>c.id===car.slug).status,'available');
 assert.equal((await request('/api/rentplatform/cars','PATCH',{id:car.id,statusOnly:true,status:'available'})).status,403);
 for(const p of ['/','/cars',`/cars/${car.slug}`]){const r=await request(p);assert.equal(r.status,200);assert.doesNotMatch((await r.text()).toLowerCase(),/müştəridədir/)}
 cookies.clear();for(const [k,v]of adminCookies)cookies.set(k,v);
 const reservations=(await (await request('/api/rentplatform/reservations?q='+code)).json()).reservations;assert.ok(reservations.some(r=>r.code===code));const booking=reservations.find(r=>r.code===code);
 for(const action of ['confirm','complete']){assert.equal((await request('/api/rentplatform/reservations','PATCH',{id:booking.id,action})).status,200);assert.equal((await (await request('/api/rentplatform/cars')).json()).cars.find(c=>c.id===car.id).status,'rented')}
 assert.equal((await request('/api/rentplatform/cars','PATCH',{id:car.id,statusOnly:true,status:'available'})).status,200);
 const audit=(await (await request('/api/rentplatform/audit')).json()).entries;assert.ok(audit.some(e=>e.entityId===car.id&&e.action==='car.status.manual'&&e.before==='rented'&&e.after==='available'&&e.actor&&e.createdAt));
 for(const p of ['/sitemap.xml','/robots.txt'])assert.equal((await request(p)).status,200);
 console.log('PASS: reservation retained; public availability unchanged; only admin status mutation; audit; confirm/complete cannot change vehicle status; CSRF rejection; sitemap and robots.');
}finally{await request('/api/rentplatform/cars','PATCH',{id:car.id,statusOnly:true,status:original})}
