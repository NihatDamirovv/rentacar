import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/cars/[slug]/controller";
export const GET=withSecurity(handleGET);
