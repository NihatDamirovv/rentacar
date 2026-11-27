import { withSecurity } from "@/lib/security";
import { handleGET, handlePUT } from "@/server/controllers/rentplatform/wheel/controller";
export const GET=withSecurity(handleGET);
export const PUT=withSecurity(handlePUT);
