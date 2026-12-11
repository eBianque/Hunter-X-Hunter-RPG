import type { NextConfig } from "next";

// cacheComponents fica DESLIGADO de propósito: o app lê a sessão (cookies) em
// quase toda página de mestre e o modelo clássico (renderização dinâmica por
// requisição) é mais simples e previsível para um app pessoal deste tamanho.
// Veja CLAUDE.md antes de religar.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
