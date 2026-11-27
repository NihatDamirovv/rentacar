import { withSecurity } from "@/lib/security";
import { handleGET, handlePOST, handlePATCH, handleDELETE } from "@/server/controllers/rentplatform/market/controller";
export const GET=withSecurity(handleGET);
export const POST=withSecurity(handlePOST);
export const PATCH=withSecurity(handlePATCH);
export const DELETE=withSecurity(handleDELETE);
