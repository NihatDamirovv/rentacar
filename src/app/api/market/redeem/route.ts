import { withSecurity } from "@/lib/security";
import { handlePOST } from "@/server/controllers/market/redeem/controller";
export const POST=withSecurity(handlePOST);
