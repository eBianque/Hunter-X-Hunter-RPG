"use client";

import { useActionState } from "react";
import { entrar, type EstadoLogin } from "./actions";

const estadoInicial: EstadoLogin = { erro: null, email: "" };

export function FormularioLogin({
  destino,
  avisoInicial,
}: {
  destino: string;
  avisoInicial: string | null;
}) {
  const [estado, acao, enviando] = useActionState(entrar, estadoInicial);
  const mensagem = estado.erro ?? avisoInicial;

  return (
    <form action={acao} className="mt-6 space-y-4" noValidate>
      <input type="hidden" name="next" value={destino} />

      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={estado.email}
          className="mt-1 block h-11 w-full rounded-lg border border-borda bg-superficie-2 px-3 text-base outline-none focus:border-aura"
        />
      </div>

      <div>
        <label htmlFor="senha" className="block text-sm font-medium">
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1 block h-11 w-full rounded-lg border border-borda bg-superficie-2 px-3 text-base outline-none focus:border-aura"
        />
      </div>

      {mensagem ? (
        <p
          role="alert"
          className="rounded-lg border border-erro/40 bg-erro-fundo px-3 py-2 text-sm text-erro"
        >
          {mensagem}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={enviando}
        aria-busy={enviando}
        className="h-11 w-full rounded-lg bg-aura font-medium text-fundo transition hover:brightness-110 disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
