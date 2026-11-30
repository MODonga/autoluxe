import { handleAuth } from "@/lib/auth-proxy";
export const POST = (req: Request) => handleAuth(req, "register");
