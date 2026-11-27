import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/auth/me/controller";
export const GET=withSecurity(handleGET);
