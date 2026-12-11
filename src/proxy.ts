import type { NextRequest } from "next/server";
import { atualizarSessaoEProteger } from "@/lib/supabase/proxy";

// No Next 16 o antigo middleware.ts se chama proxy.ts. Mesma função.
export async function proxy(request: NextRequest) {
  return atualizarSessaoEProteger(request);
}

export const config = {
  matcher: [
    // Tudo, menos arquivos estáticos e imagens.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
