let pending: Promise<string> | null = null;
async function csrf():Promise<string>{
 if(!pending)pending=fetch('/api/csrf',{credentials:'same-origin',cache:'no-store'}).then(async r=>{if(!r.ok)throw Error('csrf_failed');return (await r.json()).token}).finally(()=>{pending=null});
 return pending;
}
export async function apiFetch(input:RequestInfo|URL,init:RequestInit={}){
 const method=(init.method||'GET').toUpperCase();
 const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,window.location.origin);
 const headers=new Headers(init.headers);
 if(url.origin===window.location.origin&&!['GET','HEAD','OPTIONS'].includes(method))headers.set('X-CSRF-Token',await csrf());
 return fetch(input,{...init,headers,credentials:'same-origin'});
}
