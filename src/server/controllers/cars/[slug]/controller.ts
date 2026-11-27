import { NextRequest, NextResponse } from 'next/server';
import { findCar } from '@/server/cars/service';
export async function handleGET(_req:NextRequest,context:{params:Promise<{slug:string}>}) {
 const car=await findCar((await context.params).slug);
 return car?NextResponse.json({car}):NextResponse.json({error:'car_not_found'},{status:404});
}

