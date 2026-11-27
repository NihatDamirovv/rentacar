import { NextRequest,NextResponse } from "next/server";
import sharp from "sharp";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
export async function handlePOST(req:NextRequest){
 if(!await isAdmin())return NextResponse.json({error:'forbidden'},{status:403});
 const data=await req.formData(),file=data.get('file');
 if(!(file instanceof File)||file.size>5*1024*1024||file.size<1||!['image/jpeg','image/png','image/webp'].includes(file.type)||!/\.(jpe?g|png|webp)$/i.test(file.name))return NextResponse.json({error:'invalid_image'},{status:400});
 try{
  const bytes=Buffer.from(await file.arrayBuffer());
  const image=sharp(bytes,{limitInputPixels:25_000_000,animated:false});const meta=await image.metadata();
  if(!['jpeg','png','webp'].includes(meta.format||'')||(meta.pages||1)>1||`image/${meta.format}`!==file.type)return NextResponse.json({error:'invalid_image'},{status:400});
  const clean=await image.rotate().resize({width:1920,height:1920,fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer();
  const m=await db.media.create({data:{mime:'image/webp',data:clean.toString('base64')}});
  return NextResponse.json({url:`/api/media/${m.id}`,id:m.id});
 }catch{return NextResponse.json({error:'invalid_image'},{status:400})}
}


