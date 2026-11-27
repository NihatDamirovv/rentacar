import { withSecurity } from "@/lib/security";
import { handlePOST } from "@/server/controllers/rentplatform/login/controller";
export const POST=withSecurity(handlePOST);
