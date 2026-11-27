import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/rentplatform/stats/controller";
export const GET=withSecurity(handleGET);
