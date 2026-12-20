"""E2E do site de verdade (Next.js) contra o Supabase falso (Postgres real + RLS)."""
import json, subprocess, sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000"
erros, falhas = [], []

def sql(q):
    return subprocess.run(["psql", "-h", "127.0.0.1", "-p", "54330", "-U", "postgres", "-tA", "-c", q],
                          capture_output=True, text=True).stdout.strip()

def log(*a): print(*a, flush=True)

def confere(nome, obtido, esperado):
    ok = obtido == esperado
    log(("ok  " if ok else "FALHOU ") + nome, "" if ok else f"(esperado {esperado!r}, obtido {obtido!r})")
    if not ok: falhas.append(nome)

def esperar_salvo(pg):
    pg.wait_for_timeout(300)
    pg.locator("main [role=status]:has-text('Salvo')").first.wait_for(timeout=8000)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    pg = ctx.new_page()
    pg.on("console", lambda m: erros.append(f"{pg.url} :: {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: erros.append(f"PAGEERROR {pg.url} :: {e}"))

    # ---------------- público ----------------
    pg.goto(URL); pg.locator("main .area-c a h2").first.wait_for()
    confere("capa tem 4 cartões", pg.locator("main .area-c a h2").count(), 4)
    confere("capa resume o mundo", "mundo moderno" in pg.locator("main .area-t").inner_text(), True)
    pg.click("nav[aria-label=Principal] >> text=Mundo"); pg.wait_for_url("**/mundo")
    confere("mundo tem 5 seções", pg.locator("main article .prosa h2").count(), 5)
    pg.goto(URL + "/campanha"); pg.locator("main h1").wait_for()
    confere("campanha privada não aparece para anônimo", "ainda está escrevendo" in pg.locator("main").inner_text(), True)
    pg.goto(URL + "/sistema"); pg.locator("main h1").wait_for()
    texto = pg.locator("main").inner_text()
    confere("sistema mostra regras e tabela de perícias do ruleset", ("Como rolar" in texto) and ("Armas de Fogo" in texto), True)
    pg.fill("main input[type=search]", "Gyo"); pg.wait_for_timeout(300)
    confere("busca do sistema marca resultados", pg.locator("main mark").count() > 0, True)
    pg.goto(URL + "/modelo"); pg.locator("#fi-nome").wait_for()
    pg.fill("#fi-nome", "Teste"); pg.select_option("#fi-origem", "lutador_de_arena")
    pg.click("#pt-vigor"); [pg.keyboard.press("ArrowUp") for _ in range(4)]
    confere("modelo: setas somam 20 em Vigor", pg.locator("#pt-vigor").input_value(), "20")
    confere("modelo: vida recalculada (50+30/2+10/5=67)", pg.locator("#fl-atributos tbody tr").first.locator("td").nth(1).inner_text(), "67")
    pg.reload(); pg.locator("#fi-nome").wait_for()
    confere("modelo guarda rascunho no navegador", pg.locator("#fi-nome").input_value(), "Teste")
    pg.goto(URL + "/npcs"); pg.wait_for_url("**/login?next=%2Fnpcs")
    confere("anônimo em /npcs vai para o login", "/login" in pg.url, True)

    # ---------------- login ----------------
    pg.fill("input[name=email]", "mestre@teste"); pg.fill("input[name=senha]", "errada"); pg.click("button[type=submit]")
    pg.locator("text=E-mail ou senha incorretos").wait_for()
    confere("senha errada avisa", True, True)
    pg.fill("input[name=senha]", "senha-de-teste"); pg.click("button[type=submit]")
    pg.wait_for_url("**/npcs"); pg.locator("main h1:has-text('NPCs')").wait_for()
    pg.locator("main tbody tr").first.wait_for()
    confere("depois do login volta para /npcs com 5 NPCs", pg.locator("main tbody tr").count(), 5)
    confere("menu lateral do mestre", pg.locator("aside nav[aria-label='Área do mestre'] a").count(), 8)

    # ---------------- NPC: editar e autosalvar ----------------
    pg.click("main tbody >> text=Kazu Renner"); pg.wait_for_url("**/npcs/f0000000-0000-4000-8000-000000000004")
    pg.click("button:has-text('Editar')"); pg.locator("#pt-agilidade").wait_for()
    pg.click("#pt-agilidade"); pg.keyboard.press("ArrowUp"); esperar_salvo(pg)
    confere("NPC: Agilidade gravada no banco", sql("select pericias->>'agilidade' from fichas where nome='Kazu Renner'"), "55")
    pg.locator("#fl-nen svg g").nth(0).click(); esperar_salvo(pg)
    confere("NPC: tipo de Nen pelo hexágono gravado", sql("select tipo_nen_id from fichas where nome='Kazu Renner'"), "intensificador")
    confere("NPC: nada derivado no banco (sem coluna vida)", sql("select count(*) from information_schema.columns where table_name='fichas' and column_name in ('vida','pe','aura')"), "0")

    # Hatsu: sem mão, grau nem seletor de condição; efeitos de combate e custo gravados
    pg.click("button:has-text('Adicionar habilidade de Hatsu')"); esperar_salvo(pg)
    hz = pg.locator("fieldset:has(legend:has-text('Hatsu 1'))")
    confere("Hatsu: sem campos de mão, grau e condição",
            [hz.locator("label", has_text="Mão").count(), hz.locator("label", has_text="Grau").count(), hz.locator("label:text-is('Condição')").count()], [0, 0, 0])
    hz.locator("input[id$='-combate']").fill("Atordoado na primeira troca"); esperar_salvo(pg)
    hz.locator("input[id$='-custo']").fill("3"); esperar_salvo(pg)
    confere("Hatsu: efeitos de combate e custo gravados",
            sql("select (hatsu->0->>'efeitos_combate') || '|' || (hatsu->0->>'custo_pa') || '|' || (hatsu->0 ? 'grau')::text from fichas where nome='Kazu Renner'"),
            "Atordoado na primeira troca|3|false")

    # novo NPC
    pg.goto(URL + "/npcs/novo"); pg.locator("#fi-nome").wait_for()
    pg.fill("#fi-nome", "Guarda do Porto"); pg.click("button:has-text('Salvar NPC')")
    pg.wait_for_url("**/npcs/*-*"); pg.wait_for_timeout(500)
    confere("novo NPC gravado", sql("select count(*) from fichas where nome='Guarda do Porto'"), "1")

    # mesa com vários
    pg.goto(URL + "/npcs"); pg.locator("main tbody tr").first.wait_for()
    pg.locator("main tbody input[type=checkbox]").nth(0).check(); pg.locator("main tbody input[type=checkbox]").nth(1).check()
    pg.click("button:has-text('na mesa')"); pg.wait_for_url("**/mesa/**")
    pg.locator("main section h2").first.wait_for()
    confere("mesa com 2 colunas", pg.locator("main section h2").count(), 2)

    # ---------------- sessões ----------------
    pg.goto(URL + "/sessoes"); pg.locator("main h1:has-text('Sessões')").wait_for()
    pg.locator("main aside li").first.wait_for()
    antes = pg.locator("main aside li").count()
    pg.locator("main aside li button:has-text('virar cena')").first.click(); pg.wait_for_timeout(800)
    confere("ideia virou cena da sessão 2 (banco)", sql("select jsonb_array_length(preparacao->'cenas') from sessoes where numero=2"), "4")
    confere("ideia marcada como usada (banco)", sql("select count(*) from sessoes, jsonb_array_elements(registro->'ideias') i where numero=1 and (i->>'usada')::boolean"), "2")
    pg.click("button:has-text('Preparar')"); pg.wait_for_url("**/sessoes/*"); pg.locator("#ss-resumo").wait_for()
    pg.fill("#ss-resumo", "Aceitaram o trabalho."); esperar_salvo(pg)
    confere("resumo da sessão gravado", sql("select registro->>'resumo' from sessoes where numero=2"), "Aceitaram o trabalho.")
    pg.click("button[aria-pressed]:has-text('Jogada')"); esperar_salvo(pg)
    pg.click("button:has-text('Preparar a sessão 3')"); pg.wait_for_timeout(1000)
    confere("sessão 3 criada", sql("select count(*) from sessoes where numero=3 and status='planejada'"), "1")
    pg.fill("#ss-data", "2026-12-19"); esperar_salvo(pg)
    confere("data da sessão gravada", sql("select data from sessoes where numero=3"), "2026-12-19")

    # ---------------- campanha: escrever e publicar ----------------
    pg.goto(URL + "/campanha"); pg.locator("main article").first.wait_for()
    pg.click("main article button:has-text('Espaço reservado')")
    pg.fill("#pg-corpo", "## Premissa\n\nOs personagens chegam ao porto velho."); pg.wait_for_timeout(1500)
    pg.check("#pg-publico"); pg.wait_for_timeout(1500)
    pg.click("[role=dialog] button:has-text('Fechar')")
    confere("campanha publicada no banco", sql("select publico::text || ':' || left(corpo, 11) from paginas where slug='a-campanha'"), "true:## Premissa")

    # ---------------- organizações e gerador ----------------
    pg.goto(URL + "/organizacoes"); pg.locator("main >> text=Bando de Oro").first.wait_for()
    pg.click("main >> text=Bando de Oro"); pg.wait_for_url("**/organizacoes/*")
    confere("organização mostra membros", pg.locator("main >> text=Gaspard Oro").count() > 0, True)
    pg.goto(URL + "/gerador"); pg.locator("button:has-text('Gerar outro')").wait_for()
    pg.click("button:has-text('Ajustar e salvar')"); pg.wait_for_url("**/npcs/novo")
    pg.locator("#fi-nome").wait_for()
    confere("gerador abre rascunho com pontos", int(pg.locator("main .sticky").inner_text().split("perícias ")[1].split(" ")[0]) > 0, True)

    # ---------------- auditoria ----------------
    pg.goto(URL + "/auditoria"); pg.locator("main >> text=Mirela Tosh").first.wait_for()
    pg.locator("main table tbody input[type=checkbox]").first.check()
    pg.click("button:has-text('Liberar pontos')"); pg.click("[role=dialog] button:has-text('Confirmar')"); pg.wait_for_timeout(1200)
    confere("órfão devolvido no banco", sql("select pericias ? 'jogos_e_apostas' from fichas where nome='Mirela Tosh'"), "f")

    # ---------------- editor do sistema: nova revisão ----------------
    pg.goto(URL + "/sistema/editor"); pg.locator("[role=tablist]").wait_for()
    pg.click("[role=tablist] >> text=Criação")
    campo = pg.locator("main input[type=number]").first
    campo.fill(str(int(campo.input_value()) + 10))
    pg.click("button:has-text('Revisar impacto e aplicar')"); pg.locator("[role=dialog]").wait_for()
    pg.locator("[role=dialog] textarea, [role=dialog] input[type=text]").first.fill("Teste de revisão")
    pg.click("[role=dialog] button:has-text('Aplicar como versão 2')"); pg.wait_for_timeout(1500)
    confere("revisão 2 ativa e 1 inativa", sql("select string_agg(versao || ':' || ativo, ',' order by versao) from rulesets"), "1:false,2:true")

    # ---------------- backup ----------------
    pg.goto(URL + "/backup"); pg.locator("button:has-text('Baixar')").first.wait_for()
    with pg.expect_download() as d:
        pg.click("button:has-text('Baixar')")
    caminho = d.value.path()
    bk = json.load(open(caminho))
    confere("backup baixado tem tudo", (bk["formato"], len(bk["fichas"]), len(bk["sessoes"])), ("hxh-backup", 7, 3))
    # Backup no formato do protótipo: ids que não são UUID ("r000…", "p000…").
    import os
    pasta = os.path.join(os.path.dirname(__file__), "..", "supabase", "seed")
    ler = lambda n: json.load(open(os.path.join(pasta, n)))
    ex = ler("exemplos.json")
    paginas = ler("paginas-sistema.json") + ler("paginas-mundo-e-campanha.json")
    bk_proto = {"formato": "hxh-backup", "versao": 1,
                "rulesets": [{"id": "r0000000-0000-4000-8000-000000000001", "versao": 1, "ativo": True, "nota": "",
                              "dados": {**ler("ruleset-v1.json"), "gerador": ler("gerador-provisorio.json")}}],
                "fichas": [{**f, "ruleset_id": "r0000000-0000-4000-8000-000000000001"} for f in ex["fichas"]],
                "organizacoes": [{**o, "id": "o0000000-0000-4000-8000-000000000001"} for o in ex["organizacoes"]],
                "paginas": [{**pg_, "id": f"p0000000-0000-4000-8000-{i + 1:012d}"} for i, pg_ in enumerate(paginas)],
                "sessoes": [{**s_, "id": f"s0000000-0000-4000-8000-{i + 1:012d}"} for i, s_ in enumerate(ex["sessoes"])]}
    json.dump(bk_proto, open("/tmp/backup-prototipo.json", "w"), ensure_ascii=False)
    pg.set_input_files("main input[type=file]", "/tmp/backup-prototipo.json"); pg.wait_for_timeout(400)
    pg.click("button:has-text('Substituir tudo')"); pg.click("[role=dialog] button:has-text('Substituir')"); pg.wait_for_timeout(2500)
    confere("backup do protótipo restaurado (ids trocados)", sql("select (select count(*) from fichas) || '/' || (select count(*) from paginas) || '/' || (select count(*) from sessoes) || '/' || (select count(*) from rulesets where ativo)"), "6/13/2/1")
    confere("membros da organização apontam para fichas", sql("select count(*) from organizacoes o, jsonb_array_elements(o.membros) m where (m->>'ficha_id')::uuid in (select id from fichas)"), "4")

    # ---------------- sair e jogador ----------------
    pg.click("aside button:has-text('Sair')"); pg.wait_for_url(URL + "/"); pg.locator("header >> text=Mestre").wait_for()
    confere("depois de sair o topo mostra Mestre", pg.locator("header a:has-text('Área do mestre')").count(), 0)
    pg.goto(URL + "/login"); pg.fill("input[name=email]", "jogador@teste"); pg.fill("input[name=senha]", "senha-de-teste"); pg.click("button[type=submit]")
    pg.locator("text=não tem papel de mestre").wait_for()
    confere("jogador não entra na área do mestre", True, True)

    b.close()

log("\nERROS DE CONSOLE:", erros if erros else "nenhum")
log("FALHAS:", falhas if falhas else "nenhuma")
sys.exit(1 if falhas else 0)
