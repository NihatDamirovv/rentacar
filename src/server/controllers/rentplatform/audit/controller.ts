import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
export async function handleGET() {
 if(!await isAdmin()) return NextResponse.json({error:'forbidden'},{status:403});
 return NextResponse.json({entries:await db.auditLog.findMany({orderBy:{createdAt:'desc'},take:500})});
}


