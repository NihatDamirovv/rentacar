import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/me/codes/controller";
export const GET=withSecurity(handleGET);
