import { withSecurity } from "@/lib/security";
import { handlePOST } from "@/server/controllers/auth/login/controller";
export const POST=withSecurity(handlePOST);
