import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/rentplatform/analytics/controller";
export const GET=withSecurity(handleGET);
