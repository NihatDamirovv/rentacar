import { withSecurity } from "@/lib/security";
import { handlePOST } from "@/server/controllers/wheel/spin/controller";
export const POST=withSecurity(handlePOST);
