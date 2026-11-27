import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/* Serve uploaded images (base64 in SQLite) with long-lived caching —
   ids are cuids so the URL is effectively immutable. */
export async function handleGET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const media = await db.media.findUnique({ where: { id } });
  if (!media) return new NextResponse("Not found", { status: 404 });

  if(!["image/jpeg","image/png","image/webp"].includes(media.mime))return new NextResponse("Unsupported media",{status:415});
  const buf = Buffer.from(media.data, "base64");
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": media.mime,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}


