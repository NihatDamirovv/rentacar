import { withSecurity } from "@/lib/security";
import { handlePOST, handleGET } from "@/server/controllers/reservations/controller";
export const POST=withSecurity(handlePOST);
export const GET=withSecurity(handleGET);
