import { withSecurity } from "@/lib/security";
import { handleGET, handlePOST } from "@/server/controllers/me/notifications/controller";
export const GET=withSecurity(handleGET);
export const POST=withSecurity(handlePOST);
