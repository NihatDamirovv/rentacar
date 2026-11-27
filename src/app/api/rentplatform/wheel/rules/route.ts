import { withSecurity } from "@/lib/security";
import { handleGET, handlePUT } from "@/server/controllers/rentplatform/wheel/rules/controller";
export const GET=withSecurity(handleGET);
export const PUT=withSecurity(handlePUT);
