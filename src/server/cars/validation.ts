export const CATEGORIES = ['SUV','SEDAN','LUX','OFFROAD','COUPE','ECONOM'] as const;
export type CarQuery = {q: string; category?: string; sort: 'featured'|'priceAsc'|'priceDesc'; page: number; limit: number; minPrice?: number; maxPrice?: number};
export class CarInputError extends Error {}
export function parseCarQuery(params: URLSearchParams): CarQuery {
 const allowed=['q','category','sort','page','limit','minPrice','maxPrice'];
 for(const key of params.keys()) if(!allowed.includes(key)||params.getAll(key).length!==1)throw new CarInputError('invalid_query');
 const q=(params.get('q')||'').trim(); if(q.length>100)throw new CarInputError('invalid_search');
 const category=params.get('category')||undefined;
 if(category&&!CATEGORIES.includes(category as typeof CATEGORIES[number]))throw new CarInputError('invalid_category');
 const sort=params.get('sort')||'featured'; if(!['featured','priceAsc','priceDesc'].includes(sort))throw new CarInputError('invalid_sort');
 const number=(key:string,fallback:number,min:number,max:number)=>{const raw=params.get(key);if(raw===null)return fallback;if(!/^\d+$/.test(raw))throw new CarInputError('invalid_'+key);const n=Number(raw);if(!Number.isSafeInteger(n)||n<min||n>max)throw new CarInputError('invalid_'+key);return n;};
 const page=number('page',1,1,100000),limit=number('limit',100,1,100);
 const minPrice=params.has('minPrice')?number('minPrice',0,0,10000000):undefined;
 const maxPrice=params.has('maxPrice')?number('maxPrice',0,0,10000000):undefined;
 if(minPrice!==undefined&&maxPrice!==undefined&&minPrice>maxPrice)throw new CarInputError('invalid_price_range');
 return {q,category,sort:sort as CarQuery['sort'],page,limit,minPrice,maxPrice};
}
export function validCarInput(b: Record<string,unknown>) {
 if(typeof b.name!=='string'||!b.name.trim()||b.name.length>120)return false;
 for(const k of ['make','model'])if(b[k]!=null&&(typeof b[k]!=='string'||String(b[k]).length>120))return false;
 const integer=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(!integer(b.daily,1,10000000))return false;
 for(const k of ['weekly','monthly'])if(b[k]!=null&&b[k]!==''&&!integer(b[k],1,10000000))return false;
 if(b.seats!==undefined&&!integer(b.seats,1,20))return false;
 if(b.doors!==undefined&&!integer(b.doors,1,8))return false;
 if(b.sortOrder!==undefined&&!integer(b.sortOrder,0,10000000))return false;
 if(b.category!==undefined&&!CATEGORIES.includes(b.category as typeof CATEGORIES[number]))return false;
 if(b.tags!==undefined&&(!Array.isArray(b.tags)||b.tags.length>6||b.tags.some(t=>!CATEGORIES.includes(t))))return false;
 for(const k of ['active','ac'])if(b[k]!==undefined&&typeof b[k]!=='boolean')return false;
 if(b.status!==undefined&&!['available','rented'].includes(String(b.status)))return false;
 if(b.transmission!==undefined&&!['AUTOMATIC','MANUAL'].includes(String(b.transmission)))return false;
 return Array.isArray(b.images)&&b.images.length>=1&&b.images.length<=12&&b.images.every(p=>typeof p==='string'&&/^\/(cars\/[a-zA-Z0-9._-]+\.(webp|png|jpe?g)|api\/media\/[a-z0-9]+)$/.test(p));
}
