import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/rentplatform/users/controller";
export const GET=withSecurity(handleGET);
