import { withSecurity } from "@/lib/security";
import { handleGET, handlePOST } from "@/server/controllers/rentplatform/seo/controller";
export const GET=withSecurity(handleGET);
export const POST=withSecurity(handlePOST);
