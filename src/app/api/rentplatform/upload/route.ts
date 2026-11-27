import { withSecurity } from "@/lib/security";
import { handlePOST } from "@/server/controllers/rentplatform/upload/controller";
export const POST=withSecurity(handlePOST);
