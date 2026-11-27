import { withSecurity } from "@/lib/security";
import { handleGET, handlePOST, handlePATCH } from "@/server/controllers/rentplatform/reservations/controller";
export const GET=withSecurity(handleGET);
export const POST=withSecurity(handlePOST);
export const PATCH=withSecurity(handlePATCH);
