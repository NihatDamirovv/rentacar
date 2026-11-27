import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import { publicCar } from '@/lib/public-car';
import { CATEGORIES, type CarQuery } from './validation';
export async function listCars(query:CarQuery) {
 await ensureSeeded();
 const and:Prisma.CarWhereInput[]=[{active:true}];
 if(query.q)and.push({OR:[{name:{contains:query.q}},{make:{contains:query.q}},{model:{contains:query.q}}]});
 if(query.category)and.push({OR:[{category:query.category},{tags:{contains:JSON.stringify(query.category)}}]});
 if(query.minPrice!==undefined||query.maxPrice!==undefined)and.push({daily:{gte:query.minPrice,lte:query.maxPrice}});
 const where:Prisma.CarWhereInput={AND:and};
 const orderBy:Prisma.CarOrderByWithRelationInput[]=query.sort==='featured'?[{sortOrder:'asc'},{slug:'asc'}]:[{daily:query.sort==='priceAsc'?'asc':'desc'},{slug:'asc'}];
 const [rows,total,all]=await db.$transaction([
   db.car.findMany({where,orderBy,skip:(query.page-1)*query.limit,take:query.limit}),
   db.car.count({where}),db.car.findMany({where:{active:true},select:{category:true,tags:true}})
 ]);
 const counts:Record<string,number>={ALL:all.length};
 for(const category of CATEGORIES)counts[category]=all.filter(c=>c.category===category||JSON.parse(c.tags).includes(category)).length;
 return {cars:rows.map(publicCar),pagination:{page:query.page,limit:query.limit,total,pages:Math.ceil(total/query.limit),hasNext:query.page*query.limit<total},counts};
}
export async function findCar(slug:string) {
 if(!/^[a-z0-9][a-z0-9-]{0,127}$/i.test(slug))return null;
 await ensureSeeded();
 const car=await db.car.findUnique({where:{slug}});
 return car?.active?publicCar(car):null;
}
