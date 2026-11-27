import { withSecurity } from "@/lib/security";
import { handlePOST } from "@/server/controllers/auth/logout/controller";
export const POST=withSecurity(handlePOST);
