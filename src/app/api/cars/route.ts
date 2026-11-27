import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/cars/controller";
export const GET=withSecurity(handleGET);
