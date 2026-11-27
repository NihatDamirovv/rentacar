import type {FleetCar} from './fleet-data';
export function publicCar(c:{slug:string;name:string;make:string;model:string;category:string;tags:string;daily:number;weekly:number|null;monthly:number|null;seats:number;doors:number;transmission:string;ac:boolean;images:string}):FleetCar{
 return {id:c.slug,name:c.name,make:c.make,model:c.model,category:c.category as FleetCar['category'],tags:JSON.parse(c.tags),daily:c.daily,weekly:c.weekly,monthly:c.monthly,status:'available',busyUntil:null,seats:c.seats,doors:c.doors,transmission:c.transmission,ac:c.ac,images:JSON.parse(c.images)};
}
