import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/index/controller";
export const GET=withSecurity(handleGET);
