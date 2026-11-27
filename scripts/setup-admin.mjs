import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const username=process.env.ADMIN_USERNAME,password=process.env.ADMIN_PASSWORD;
if(!username||!password||username.length>80||password.length<16||Buffer.byteLength(password)>72)throw Error('Set ADMIN_USERNAME and a unique 16+ character ADMIN_PASSWORD in the private environment');
const db=new PrismaClient();
try{await db.$transaction(async tx=>{for(const [key,value]of [['admin_username',username],['admin_hash',await bcrypt.hash(password,12)]])await tx.setting.upsert({where:{key},create:{key,value},update:{value}});await tx.session.deleteMany({where:{isAdmin:true}});await tx.setting.deleteMany({where:{key:'admin_totp_counter'}});await tx.auditLog.create({data:{actor:'private-cli',action:'admin.credentials.rotated',entityId:username}})});console.log('Administrator updated. Existing administrator sessions revoked. Remove ADMIN_PASSWORD from runtime configuration.')}finally{await db.$disconnect()}
