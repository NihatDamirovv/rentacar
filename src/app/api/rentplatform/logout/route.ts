import { withSecurity } from "@/lib/security";
import { handlePOST } from "@/server/controllers/rentplatform/logout/controller";
export const POST=withSecurity(handlePOST);
