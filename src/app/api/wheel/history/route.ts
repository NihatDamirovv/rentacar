import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/wheel/history/controller";
export const GET=withSecurity(handleGET);
