import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/rentplatform/audit/controller";
export const GET=withSecurity(handleGET);
