import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/wheel/controller";
export const GET=withSecurity(handleGET);
