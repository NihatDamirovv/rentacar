import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/rentplatform/codes/controller";
export const GET=withSecurity(handleGET);
