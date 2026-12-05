import { handleTwoFactor } from "@/lib/auth-proxy";
export const POST = (req: Request) => handleTwoFactor(req);
