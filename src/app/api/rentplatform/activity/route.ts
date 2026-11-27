import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/rentplatform/activity/controller";
export const GET=withSecurity(handleGET);
