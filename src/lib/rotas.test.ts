import { describe, expect, it } from "vitest";
import { destinoSeguro, ehRotaDeMestre, INICIO_DO_MESTRE } from "./rotas";

describe("rotas do mestre", () => {
  it("protege a área do mestre e deixa as públicas abertas", () => {
    for (const c of ["/sessoes", "/sessoes/abc", "/npcs/x/mesa", "/mesa/a--b", "/sistema/editor", "/backup"])
      expect(ehRotaDeMestre(c), c).toBe(true);
    for (const c of ["/", "/mundo", "/campanha", "/sistema", "/modelo", "/login", "/sessoesx", "/mesas"])
      expect(ehRotaDeMestre(c), c).toBe(false);
  });

  it("só aceita destino interno no login", () => {
    expect(destinoSeguro("/npcs/1")).toBe("/npcs/1");
    expect(destinoSeguro("//mal.com")).toBe(INICIO_DO_MESTRE);
    expect(destinoSeguro("https://mal.com")).toBe(INICIO_DO_MESTRE);
    expect(destinoSeguro(undefined)).toBe(INICIO_DO_MESTRE);
  });
});
