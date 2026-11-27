import { withSecurity } from "@/lib/security";
import { handlePOST } from "@/server/controllers/auth/register/controller";
export const POST=withSecurity(handlePOST);
