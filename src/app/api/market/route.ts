import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/market/controller";
export const GET=withSecurity(handleGET);
