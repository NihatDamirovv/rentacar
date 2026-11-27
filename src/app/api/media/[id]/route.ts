import { withSecurity } from "@/lib/security";
import { handleGET } from "@/server/controllers/media/[id]/controller";
export const GET=withSecurity(handleGET);
