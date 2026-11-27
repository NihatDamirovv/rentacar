import { NextRequest, NextResponse } from 'next/server';
import { listCars } from '@/server/cars/service';
import { parseCarQuery, CarInputError } from '@/server/cars/validation';
export async function handleGET(req:NextRequest) {
 try {return NextResponse.json(await listCars(parseCarQuery(req.nextUrl.searchParams)));}
 catch(error){if(error instanceof CarInputError)return NextResponse.json({error:error.message},{status:400});throw error;}
}

