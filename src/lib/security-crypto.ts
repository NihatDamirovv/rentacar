import { createHmac, randomBytes, timingSafeEqual, createHash } from "node:crypto";
const cryptoGlobal=globalThis as unknown as {rentacardostDevSecret?:string};
const devSecret=cryptoGlobal.rentacardostDevSecret??=randomBytes(32).toString('hex');
export function secret(){const s=process.env.CSRF_SECRET;if(!s&&process.env.NODE_ENV==='production')throw Error('CSRF_SECRET required');if(s&&s.length<32)throw Error('CSRF_SECRET too short');return s||devSecret}
export const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
export function safeMatch(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
export function issueCsrf(session:string){const value=`${Date.now()}.${randomBytes(32).toString('hex')}`;return `${value}.${createHmac('sha256',secret()).update(`${session}:${value}`).digest('hex')}`}
export function checkCsrf(token:string,session:string){
 const parts=token.split('.');if(parts.length!==3||!/^\d{13}$/.test(parts[0])||!/^[a-f0-9]{64}$/.test(parts[1]))return false;
 const age=Date.now()-Number(parts[0]);if(age<0||age>3600_000)return false;
 return safeMatch(parts[2],createHmac('sha256',secret()).update(`${session}:${parts[0]}.${parts[1]}`).digest('hex'));
}
export function totpCounter(secret32:string,token:string,now=Date.now()):number|null{
 if(!/^\d{6}$/.test(token))return null;
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits='';
 for(const c of secret32.toUpperCase().replace(/[ =]/g,'')){const i=alphabet.indexOf(c);if(i<0)return null;bits+=i.toString(2).padStart(5,'0')}
 const bytes:number[]=[];for(let i=0;i+8<=bits.length;i+=8)bytes.push(parseInt(bits.slice(i,i+8),2));
 if(bytes.length<20)return null;
 const key=Buffer.from(bytes),step=Math.floor(now/30000);
 for(let n=step-1;n<=step+1;n++){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(n));const h=createHmac('sha1',key).update(b).digest();const offset=h[19]&15;const code=String((h.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0');if(safeMatch(code,token))return n}
 return null;
}
