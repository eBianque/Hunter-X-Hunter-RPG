-- Gerado por supabase/seed/gerar-seed.mjs. Não edite à mão.
begin;

insert into public.rulesets (id, versao, dados, nota, ativo) values (
  'a0000000-0000-4000-8000-000000000001', 1, $j${"formato":1,"grupos_pericia":[{"id":"fisicas","nome":"Físicas"},{"id":"mente_e_percepcao","nome":"Mente e Percepção"},{"id":"sociais","nome":"Sociais"},{"id":"conhecimento","nome":"Conhecimento"},{"id":"oficio","nome":"Ofício"}],"pericias":[{"id":"forca","nome":"Força","grupo_id":"fisicas","base":10,"ativa":true},{"id":"agilidade","nome":"Agilidade","grupo_id":"fisicas","base":10,"ativa":true},{"id":"vigor","nome":"Vigor","grupo_id":"fisicas","base":10,"ativa":true},{"id":"atletismo","nome":"Atletismo","grupo_id":"fisicas","base":10,"ativa":true},{"id":"esquiva","nome":"Esquiva","grupo_id":"fisicas","base":10,"ativa":true},{"id":"luta","nome":"Luta","grupo_id":"fisicas","base":15,"ativa":true},{"id":"armas_brancas","nome":"Armas Brancas","grupo_id":"fisicas","base":10,"ativa":true},{"id":"arremesso","nome":"Arremesso","grupo_id":"fisicas","base":10,"ativa":true},{"id":"armas_de_fogo","nome":"Armas de Fogo","grupo_id":"fisicas","base":10,"ativa":true},{"id":"furtividade","nome":"Furtividade","grupo_id":"fisicas","base":10,"ativa":true},{"id":"vontade","nome":"Vontade","grupo_id":"mente_e_percepcao","base":10,"ativa":true},{"id":"percepcao","nome":"Percepção","grupo_id":"mente_e_percepcao","base":15,"ativa":true},{"id":"investigacao","nome":"Investigação","grupo_id":"mente_e_percepcao","base":10,"ativa":true},{"id":"rastreamento","nome":"Rastreamento","grupo_id":"mente_e_percepcao","base":5,"ativa":true},{"id":"intuicao","nome":"Intuição","grupo_id":"mente_e_percepcao","base":10,"ativa":true},{"id":"presenca","nome":"Presença","grupo_id":"sociais","base":10,"ativa":true},{"id":"persuasao","nome":"Persuasão","grupo_id":"sociais","base":10,"ativa":true},{"id":"enganacao","nome":"Enganação","grupo_id":"sociais","base":10,"ativa":true},{"id":"intimidacao","nome":"Intimidação","grupo_id":"sociais","base":10,"ativa":true},{"id":"negociacao","nome":"Negociação","grupo_id":"sociais","base":10,"ativa":true},{"id":"documentacao","nome":"Documentação","grupo_id":"conhecimento","base":10,"ativa":true},{"id":"medicina","nome":"Medicina","grupo_id":"conhecimento","base":5,"ativa":true},{"id":"ciencias","nome":"Ciências","grupo_id":"conhecimento","base":5,"ativa":true},{"id":"historia_e_arqueologia","nome":"História e Arqueologia","grupo_id":"conhecimento","base":5,"ativa":true},{"id":"fauna_e_flora","nome":"Fauna e Flora","grupo_id":"conhecimento","base":5,"ativa":true},{"id":"tecnologia","nome":"Tecnologia","grupo_id":"conhecimento","base":5,"ativa":true},{"id":"adestramento","nome":"Adestramento","grupo_id":"conhecimento","base":5,"ativa":true},{"id":"submundo","nome":"Submundo","grupo_id":"conhecimento","base":5,"ativa":true},{"id":"sobrevivencia","nome":"Sobrevivência","grupo_id":"oficio","base":10,"ativa":true},{"id":"prestidigitacao","nome":"Prestidigitação","grupo_id":"oficio","base":10,"ativa":true},{"id":"pilotagem","nome":"Pilotagem","grupo_id":"oficio","base":10,"ativa":true},{"id":"gastronomia","nome":"Gastronomia","grupo_id":"oficio","base":10,"ativa":true},{"id":"cartografia","nome":"Cartografia","grupo_id":"oficio","base":10,"ativa":true},{"id":"idiomas_nativa","nome":"Idiomas (nativa)","grupo_id":"oficio","base":60,"ativa":true},{"id":"idiomas_outras","nome":"Idiomas (outras)","grupo_id":"oficio","base":1,"ativa":true}],"pericias_nen":[{"id":"ten","nome":"Ten","categoria":"basica","inicio":10,"custo":"Sem custo"},{"id":"zetsu","nome":"Zetsu","categoria":"basica","inicio":10,"custo":"Sem custo"},{"id":"ren","nome":"Ren","categoria":"basica","inicio":10,"custo":""},{"id":"gyo","nome":"Gyo","categoria":"avancada","inicio":5,"custo":"1 PA por turno"},{"id":"in","nome":"In","categoria":"avancada","inicio":5,"custo":"1 PA por turno"},{"id":"en","nome":"En","categoria":"avancada","inicio":5,"custo":"2 PA por turno"},{"id":"shu","nome":"Shu","categoria":"avancada","inicio":5,"custo":"1 PA por objeto por turno"},{"id":"ko","nome":"Ko","categoria":"avancada","inicio":5,"custo":"todo o Fluxo"},{"id":"ken","nome":"Ken","categoria":"avancada","inicio":5,"custo":"via Fluxo"},{"id":"ryu","nome":"Ryu","categoria":"avancada","inicio":5,"custo":"teste por turno"}],"origens":[{"id":"lutador_de_arena","nome":"Lutador de Arena","pericias":["luta","esquiva","atletismo","presenca","intimidacao","percepcao","medicina","intuicao"]},{"id":"cacador_de_recompensas","nome":"Caçador de Recompensas","pericias":["rastreamento","investigacao","furtividade","arremesso","intuicao","percepcao","submundo","enganacao"]},{"id":"explorador","nome":"Explorador","pericias":["sobrevivencia","atletismo","fauna_e_flora","historia_e_arqueologia","rastreamento","pilotagem","percepcao","idiomas_outras"]},{"id":"mafioso","nome":"Mafioso","pericias":["submundo","intimidacao","negociacao","enganacao","armas_de_fogo","intuicao","persuasao","armas_brancas"]},{"id":"cientista_ou_medico","nome":"Cientista ou Médico","pericias":["medicina","ciencias","documentacao","investigacao","tecnologia","fauna_e_flora","percepcao","persuasao"]},{"id":"ladrao","nome":"Ladrão","pericias":["prestidigitacao","furtividade","agilidade","armas_brancas","enganacao","tecnologia","percepcao","submundo"]},{"id":"hacker","nome":"Hacker","pericias":["tecnologia","investigacao","enganacao","ciencias","negociacao","percepcao","submundo","idiomas_outras"]},{"id":"faz_tudo","nome":"Faz tudo","pericias":["atletismo","percepcao","intuicao","tecnologia","documentacao","gastronomia","pilotagem","medicina"]}],"categorias_nen":[{"id":"intensificacao","nome":"Intensificação"},{"id":"transmutacao","nome":"Transmutação"},{"id":"conjuracao","nome":"Conjuração"},{"id":"especializacao","nome":"Especialização"},{"id":"manipulacao","nome":"Manipulação"},{"id":"emissao","nome":"Emissão"}],"afinidade":{"por_distancia":[100,80,60,40],"exclusivas":[{"categoria_id":"especializacao","tipos_permitidos":["especialista"],"valor_para_outros":0}]},"tipos_nen":[{"id":"intensificador","nome":"Intensificador","categoria_id":"intensificacao","mao_natural":"pressao","estilo":{"nome":"Esmagar","efeito":"os pontos de Aura em Ataque valem +3 cada em vez de +2; se vencer o janken nessas condições e acertar um golpe, pode destruir uma condição de cena"}},{"id":"emissor","nome":"Emissor","categoria_id":"emissao","mao_natural":"pressao","estilo":{"nome":"Alcance","efeito":"a Pressão dele não exige alcance — a aura atravessa a cena; se vencer o Janken, também reposiciona o alvo ou a si mesmo"}},{"id":"transmutador","nome":"Transmutador","categoria_id":"transmutacao","mao_natural":"leitura","estilo":{"nome":"Truque","efeito":"a aura dele fica ilegível na troca: não responde pergunta de Leitura e, mesmo perdendo o Janken, declara só o total do Fluxo, não a divisão"}},{"id":"especialista","nome":"Especialista","categoria_id":"especializacao","mao_natural":"leitura","estilo":{"nome":"Exceção","efeito":"uma quebra de regra do Janken definida na criação com o mestre (ex.: mostrar a mão depois de todos 1x por cena)"}},{"id":"manipulador","nome":"Manipulador","categoria_id":"manipulacao","mao_natural":"trama","estilo":{"nome":"Domínio","efeito":"cria, altera ou ativa uma condição de cena a seu favor nesta troca; depende da narração e do ambiente"}},{"id":"conjurador","nome":"Conjurador","categoria_id":"conjuracao","mao_natural":"trama","estilo":{"nome":"Ferramenta","efeito":"o efeito ou alguma habilidade do objeto conjurado entra com custo de -2 PA (mínimo de 1 PA) nesta troca"}}],"janken":{"abordagens":[{"id":"pressao","nome":"Pressão","descricao":"avançar, forçar, não dar tempo","vence":"leitura"},{"id":"leitura","nome":"Leitura","descricao":"observar, esperar a brecha, contra-atacar","vence":"trama"},{"id":"trama","nome":"Trama","descricao":"usar o ambiente, enganar, armar, ativar Hatsu","vence":"pressao"}]},"estados":[{"id":"agarrado","nome":"Agarrado","o_que_e":"Alguém está segurando você","em_regra":"Não se move; 1 dado de penalidade no que for físico","como_sai":"1 ação e um teste de Força ou Agilidade oposto à Força de quem segura"},{"id":"segurando","nome":"Segurando","o_que_e":"Você está prendendo alguém","em_regra":"Move metade de seu deslocamento carregando o segurado","como_sai":"Largar, de graça, a qualquer momento"},{"id":"imovel","nome":"Imóvel","o_que_e":"Preso ao lugar: amarrado, sob peso, pé preso. Os braços funcionam","em_regra":"Esquiva com 1 dado de penalidade e não pode realizar ação de movimento","como_sai":"1 ação e o teste que a prisão pedir: Força para arrebentar, Agilidade para escorregar, Prestidigitação para o nó"},{"id":"caido","nome":"Caído","o_que_e":"No chão","em_regra":"Seu ataque corpo a corpo é com 1 dado de penalidade; quem ataca você de perto rola com 1 dado de bônus","como_sai":"Levantar custa 1 ação"},{"id":"atordoado","nome":"Atordoado","o_que_e":"O mundo saiu do lugar","em_regra":"1 ação a menos na próxima troca","como_sai":"Sozinho, no fim da troca seguinte (acumula até 3 em uma única rodada)"},{"id":"paralisado","nome":"Paralisado","o_que_e":"Seu corpo não responde direito","em_regra":"Perde todas as ações","como_sai":"Pela causa; na dúvida, um teste de Vigor ou Vontade por troca"},{"id":"cego","nome":"Cego","o_que_e":"Não enxerga","em_regra":"O que depender da visão é feito com 2 dados de penalidade","como_sai":"1 ação limpando os olhos, ou quando a causa passa"},{"id":"exposto","nome":"Exposto","o_que_e":"Perdeu a guarda","em_regra":"O próximo ataque contra você nesta troca rola com 1 dado de bônus","como_sai":"No fim da troca"},{"id":"sangrando","nome":"Sangrando","o_que_e":"Ferimento aberto","em_regra":"Perde 1d4 de Vida no começo de cada troca","como_sai":"1 ação e um teste de Medicina"},{"id":"envenenado","nome":"Envenenado","o_que_e":"Veneno, gás, toxina de criatura","em_regra":"1 dado de penalidade no que for físico, e 1d4 de Vida por troca","como_sai":"Um teste de Vigor por troca, e o primeiro sucesso encerra. Antídoto ou Medicina encerram na hora"},{"id":"apavorado","nome":"Apavorado","o_que_e":"A Vontade cedeu: medo, intimidação, pressão de aura","em_regra":"1 dado de penalidade perto ou diretamente contra a fonte do estado","como_sai":"1 ação e um teste de Vontade, ou sair de perto"},{"id":"aura_esgotada","nome":"Aura esgotada","o_que_e":"PA a zero","em_regra":"Sem Ten, Ren nem Hatsu","como_sai":"Ren/10 por troca parado em Zetsu, ou 1 hora de descanso"},{"id":"morrendo","nome":"Morrendo","o_que_e":"Vida a zero","em_regra":"Inconsciente; teste de Vigor por turno","como_sai":"Medicina estabiliza"}],"condicoes_cena":[{"id":"campo_aberto","nome":"Campo aberto, sem cobertura","o_que_muda":"Armas de Fogo e Arremesso com 1 dado de bônus; Furtividade só com Zetsu ou escuridão","quando_falha":"Atravessar sob fogo pede Atletismo, e quem falha fica Exposto"},{"id":"espaco_apertado","nome":"Espaço apertado (corredor, elevador, escada)","o_que_muda":"Luta com 1 dado de bônus; Esquiva e arma longa com 1 de penalidade; ninguém flanqueia nem cerca","quando_falha":"Quem perde o pé fica Caído e tranca a passagem"},{"id":"terreno_cheio_de_objetos","nome":"Terreno cheio de objetos (floresta, depósito, ruína)","o_que_muda":"1 ação para se encaixar numa cobertura: quem atira em você rola com 1 dado de penalidade enquanto você ficar nela; Furtividade com 1 de bônus","quando_falha":"Correr pelo meio pede Agilidade, e quem falha fica Caído"},{"id":"territorio_preparado_por_um_dos_lados","nome":"Território preparado por um dos lados","o_que_muda":"Quem preparou rola Furtividade, Percepção e Atletismo com 1 dado de bônus ali dentro","quando_falha":"O outro lado gasta 1 ação e um teste de Investigação por armadilha que queira achar antes"},{"id":"escuridao_ou_fumaca","nome":"Escuridão ou fumaça","o_que_muda":"Tudo que depende de ver com 1 dado de penalidade, 2 no breu; Furtividade com 1 de bônus; En atravessa, Gyo não","quando_falha":"Perder o alvo de vista: achar de novo custa 1 ação"},{"id":"multidao","nome":"Multidão","o_que_muda":"Furtividade e Enganação com 1 de bônus; tiro e efeito de área pegam civis","quando_falha":"A falha de 96–100 acerta um civil"},{"id":"chao_ruim","nome":"Chão ruim (lama, gelo, escombro, água na canela)","o_que_muda":"Mover custa 2 ações, ou 1 ação e um teste de Atletismo; Agilidade e Esquiva com 1 de penalidade","quando_falha":"Falhou, fica Caído"},{"id":"altura","nome":"Altura (telhado, andaime, viga)","o_que_muda":"Esquiva com 1 de penalidade, porque recuar é cair","quando_falha":"Quem fica Caído ou é empurrado rola Agilidade ou cai: 1d6 por 3 metros"}],"habilidades":[{"id":"sequencia_fechada","nome":"Sequência fechada","categoria":"Combate","requisitos":[{"pericia_id":"luta","minimo":60}],"custo":"1 PE","efeito":"Seu segundo e terceiro ataques na mesma troca somam mais 1 dado de penalidade à defesa do alvo, até o limite de 2."},{"id":"golpe_de_abertura","nome":"Golpe de abertura","categoria":"Combate","requisitos":[{"pericia_id":"luta","minimo":50},{"pericia_id":"percepcao","minimo":50}],"custo":"1 PE","efeito":"Contra alvo que ainda não agiu na cena, seu primeiro ataque rola com 1 dado de bônus e soma 1d4 ao dano."},{"id":"quebra_guarda","nome":"Quebra-guarda","categoria":"Combate","requisitos":[{"pericia_id":"forca","minimo":60}],"custo":"2 PE","efeito":"Se o golpe acertar, o alvo fica Exposto."},{"id":"golpe_no_ponto_certo","nome":"Golpe no ponto certo","categoria":"Combate","requisitos":[{"pericia_id":"luta","minimo":50},{"pericia_id":"medicina","minimo":40}],"custo":"2 PE após acertar um golpe","efeito":"O alvo rola Vigor e fica Atordoado 2 em uma Falha e fica Atordoado em um sucesso Normal ou Difícil, não acontecendo nada em um Sucesso Extremo."},{"id":"rasteira","nome":"Rasteira","categoria":"Combate","requisitos":[{"pericia_id":"luta","minimo":50}],"custo":"1 PE","efeito":"Acertando, o alvo fica Caído em vez de levar dano."},{"id":"corte_profundo","nome":"Corte profundo","categoria":"Combate","requisitos":[{"pericia_id":"armas_brancas","minimo":55}],"custo":"1 PE","efeito":"Num acerto Difícil ou melhor, o alvo fica Sangrando."},{"id":"tiro_medido","nome":"Tiro medido","categoria":"Combate","requisitos":[{"pericia_id":"armas_de_fogo","minimo":55}],"custo":"1 ação","efeito":"Gaste uma ação mirando. O próximo tiro nesta troca rola com 1 dado de bônus e ignora cobertura parcial."},{"id":"salva_de_arremessos","nome":"Salva de arremessos","categoria":"Combate","requisitos":[{"pericia_id":"arremesso","minimo":60}],"custo":"1 PE","efeito":"Arremesse até três objetos pequenos com uma ação só, um teste por alvo, com 1 dado de penalidade se forem alvos diferentes."},{"id":"investida","nome":"Investida","categoria":"Combate","requisitos":[{"pericia_id":"atletismo","minimo":50},{"pericia_id":"forca","minimo":50}],"custo":"3 PE","efeito":"Avance e ataque com uma ação só. Acertando, o alvo fica Caído e você toma o lugar dele."},{"id":"luta_suja","nome":"Luta suja","categoria":"Combate","requisitos":[{"pericia_id":"luta","minimo":40},{"pericia_id":"enganacao","minimo":40}],"custo":"2 PE e 1 ação","efeito":"Areia, cusparada ou tapa na cara: o alvo rola Percepção ou fica Cego até o fim do turno. Uma vez por oponente."},{"id":"encaixar_o_golpe","nome":"Encaixar o golpe","categoria":"Defesa","requisitos":[{"pericia_id":"vigor","minimo":60}],"custo":"4 PE","efeito":"Depois de ver o dano de um golpe que acertou você, corte-o pela metade. Uma vez por turno."},{"id":"leitura_de_guarda","nome":"Leitura de guarda","categoria":"Defesa","requisitos":[{"pericia_id":"intuicao","minimo":55}],"custo":"4 PE","efeito":"Perdendo o Janken, uma vez por turno, você pode gastar essa habilidade para anular o dado bônus do oponente caso ele te ataque."},{"id":"pe_firme","nome":"Pé firme","categoria":"Defesa","requisitos":[{"pericia_id":"atletismo","minimo":55}],"custo":"Passiva","efeito":"Você não fica Caído facilmente, só por queda de verdade, qualquer teste para resistir a derrubada é feito com vantagem."},{"id":"segundo_folego","nome":"Segundo fôlego","categoria":"Defesa","requisitos":[{"pericia_id":"vigor","minimo":70}],"custo":"2 PE","efeito":"Terminando uma troca sem atacar, recupere 1d6 mais Vigor/10 de Vida. Uma vez por cena."},{"id":"parkour","nome":"Parkour","categoria":"Movimento","requisitos":[{"pericia_id":"agilidade","minimo":55}],"custo":"3 PE","efeito":"Telhado, andaime e parede viram caminho: mover-se por eles não pede teste nem gasta ação a mais."},{"id":"queda_controlada","nome":"Queda controlada","categoria":"Movimento","requisitos":[{"pericia_id":"agilidade","minimo":50}],"custo":"2 PE","efeito":"Ignore o dano de quedas de até dez metros, caia de pé e não fique Caído."},{"id":"escapista","nome":"Escapista","categoria":"Movimento","requisitos":[{"pericia_id":"agilidade","minimo":55}],"custo":"2 PE","efeito":"Saia de Agarrado ou Imóvel sem gastar ação. Uma vez por turno."},{"id":"arrancada","nome":"Arrancada","categoria":"Movimento","requisitos":[{"pericia_id":"atletismo","minimo":60}],"custo":"3 PE","efeito":"Numa perseguição, vença uma troca sem rolar. Uma vez por cena."},{"id":"sombra","nome":"Sombra","categoria":"Furtividade","requisitos":[{"pericia_id":"furtividade","minimo":60}],"custo":"1 PE","efeito":"Seguir alguém em multidão ou escuridão não pede teste. Só não conta se o alvo procurar por você de propósito. Caso queria, pode usar essa habilidade repetidamente em uma mesma cena dentro das condições da habilidade."},{"id":"maos_leves","nome":"Mãos leves","categoria":"Furtividade","requisitos":[{"pericia_id":"prestidigitacao","minimo":60}],"custo":"1 PE","efeito":"Tire ou plante um objeto pequeno em alguém com Prestidigitação contra a Percepção do alvo, sem gastar ação."},{"id":"entrada_limpa","nome":"Entrada limpa","categoria":"Furtividade","requisitos":[{"pericia_id":"prestidigitacao","minimo":50},{"pericia_id":"tecnologia","minimo":50}],"custo":"2 PE","efeito":"Fechaduras comuns abrem sem teste. As eletrônicas rolam Tecnologia com 1 dado de bônus."},{"id":"emboscada_preparada","nome":"Emboscada preparada","categoria":"Furtividade","requisitos":[{"pericia_id":"furtividade","minimo":50},{"pericia_id":"intuicao","minimo":40}],"custo":"3 PE","efeito":"Na primeira troca de uma emboscada montada por você, pode realizar um ataque extra sem gastar ação."},{"id":"peso_do_nome","nome":"Peso do nome","categoria":"Social","requisitos":[{"pericia_id":"intimidacao","minimo":60}],"custo":"2 PE","efeito":"Vencendo uma troca de Intimidação, o alvo fica Atordoado além de Apavorado. Contra civis vence sem rolar quando você tem vantagem clara de arma, número ou posição."},{"id":"mentira_redonda","nome":"Mentira redonda","categoria":"Social","requisitos":[{"pericia_id":"enganacao","minimo":60}],"custo":"1 PE","efeito":"Uma mentira sua é bem difícil de ser percebida. Rolagens feitas para sustentar uma mentira sua é realizado com vantagem."},{"id":"preco_real","nome":"Preço real","categoria":"Social","requisitos":[{"pericia_id":"negociacao","minimo":55},{"pericia_id":"submundo","minimo":40}],"custo":"1 ação","efeito":"Consegue analisar bem o alvo em uma negociação, pode fazer um teste de Intuição ou Percepção contra o alvo para saber o quão amigável ou solícito ele está."},{"id":"nome_conhecido","nome":"Nome conhecido","categoria":"Social","requisitos":[{"pericia_id":"presenca","minimo":50},{"pericia_id":"submundo","minimo":50}],"custo":"Passiva","efeito":"Você conhece gente em toda cidade grande. Uma vez por arco, o mestre lhe dá um contato com um favor pequeno a cobrar."},{"id":"ler_a_sala","nome":"Ler a sala","categoria":"Social","requisitos":[{"pericia_id":"intuicao","minimo":60}],"custo":"2 PE","efeito":"Ao entrar numa cena social, faça uma pergunta ao mestre sem rolar e sem gastar ação."},{"id":"olho_treinado","nome":"Olho treinado","categoria":"Percepção","requisitos":[{"pericia_id":"percepcao","minimo":60}],"custo":"Passiva","efeito":"Armadilha, câmera e vigia à vista que o jogador procura são apontados pelo mestre sem teste."},{"id":"reconstituicao","nome":"Reconstituição","categoria":"Percepção","requisitos":[{"pericia_id":"investigacao","minimo":60}],"custo":"3 PE","efeito":"Numa cena de crime ou de luta, descubra a ordem do que aconteceu e quantas pessoas estavam ali."},{"id":"rastro_frio","nome":"Rastro frio","categoria":"Percepção","requisitos":[{"pericia_id":"rastreamento","minimo":55}],"custo":"Passiva","efeito":"Qualquer teste de rastreamento a DT é diminuída em um Sucesso (não conta Falha para Normal)."},{"id":"catalogo_de_bestas","nome":"Catálogo de bestas","categoria":"Conhecimento","requisitos":[{"pericia_id":"fauna_e_flora","minimo":50}],"custo":"1 ação","efeito":"Identifique a criatura, o que ela come, do que ela foge e onde ela é frágil."},{"id":"diagnostico_rapido","nome":"Diagnóstico rápido","categoria":"Conhecimento","requisitos":[{"pericia_id":"medicina","minimo":50}],"custo":"2 PE","efeito":"Num corpo, a DT para saber a causa da morte, há quanto tempo foi e se o ferimento é de arma, de animal ou de aura é diminuída em um Sucesso (não conta Falha para Normal)."},{"id":"primeiro_atendimento","nome":"Primeiro atendimento","categoria":"Conhecimento","requisitos":[{"pericia_id":"medicina","minimo":55}],"custo":"1 ação + 2 PE","efeito":"Estabilize quem está Morrendo, tire o Sangrando e devolva 1d6 de Vida. Uma vez por pessoa por cena."},{"id":"engenharia_reversa","nome":"Engenharia reversa","categoria":"Conhecimento","requisitos":[{"pericia_id":"tecnologia","minimo":60}],"custo":"1 hora","efeito":"Testes para analisar abrindo um aparelho e entender o que ele faz, como se usa e como se quebra tem sua DT diminuída em um Sucesso (não conta Falha para Normal)."},{"id":"mateiro","nome":"Mateiro","categoria":"Sobrevivência","requisitos":[{"pericia_id":"sobrevivencia","minimo":55}],"custo":"Passiva","efeito":"Comida, água e abrigo no mato (se existirem) para si mesmo saem sem teste, além de não sofrer penalidade por dormir mal."},{"id":"cozinha_de_campo","nome":"Cozinha de campo","categoria":"Sobrevivência","requisitos":[{"pericia_id":"gastronomia","minimo":50}],"custo":"1 hora","efeito":"Uma refeição bem feita devolve 1d4 de PE a quem comer. Uma vez por dia."},{"id":"mapa_na_cabeca","nome":"Mapa na cabeça","categoria":"Sobrevivência","requisitos":[{"pericia_id":"cartografia","minimo":55}],"custo":"Passiva","efeito":"Você não se perde e sabe a rota mais curta de qualquer caminho que já tenha feito uma vez."},{"id":"piloto_nato","nome":"Piloto nato","categoria":"Sobrevivência","requisitos":[{"pericia_id":"pilotagem","minimo":60}],"custo":"1 PE","efeito":"Em perseguição de veículo, ignore uma condição de cena desfavorável."},{"id":"ouvido_para_linguas","nome":"Ouvido para línguas","categoria":"Sobrevivência","requisitos":[{"pericia_id":"idiomas_outras","minimo":40}],"custo":"Passiva","efeito":"Você se vira em qualquer língua no básico: comprar, pedir informação, ameaçar e pedir ajuda, sem teste."},{"id":"tendencia_falsa","nome":"Tendência falsa","categoria":"Janken","requisitos":[{"pericia_id":"enganacao","minimo":60}],"custo":"1 PE","efeito":"Anuncie em voz alta a mão que vai jogar. Mostrando outra, o oponente rola aquela troca com 1 dado de penalidade. Uma vez por cena."},{"id":"mao_firme","nome":"Mão firme","categoria":"Janken","requisitos":[{"pericia_id":"vontade","minimo":55}],"custo":"Passiva","efeito":"Você ganha os empates de Janken enquanto estiver com menos da metade da Vida."},{"id":"jogo_de_cintura","nome":"Jogo de cintura","categoria":"Janken","requisitos":[{"pericia_id":"agilidade","minimo":60}],"custo":"2 PE","efeito":"Uma vez por cena, trate uma derrota no Janken como empate."},{"id":"canivete_suico","nome":"Canivete Suíço","categoria":"Janken","requisitos":[{"pericia_id":"intuicao","minimo":55}],"custo":"3 PE","efeito":"Uma vez por cena, pode receber a habilidade de estilo do Janken jogando outra mão."}],"hatsu":{"caracteristicas":[{"id":"reforcar","nome":"Reforçar","categoria_id":"intensificacao","descricao":"aumenta dano, resistência ou força do que a ação já faz."},{"id":"acumular","nome":"Acumular","categoria_id":"intensificacao","descricao":"o efeito cresce a cada troca seguida em que a condição se mantém"},{"id":"lancar","nome":"Lançar","categoria_id":"emissao","descricao":"a ação funciona à distância."},{"id":"projetar","nome":"Projetar","categoria_id":"emissao","descricao":"a aura age sozinha, longe do corpo"},{"id":"alterar","nome":"Alterar","categoria_id":"transmutacao","descricao":"dá uma propriedade à aura (elástica, cortante, elétrica, grudenta)."},{"id":"adaptar","nome":"Adaptar","categoria_id":"transmutacao","descricao":"a aura muda conforme o alvo ou a situação"},{"id":"materializar","nome":"Materializar","categoria_id":"conjuracao","descricao":"cria um objeto de aura."},{"id":"vincular","nome":"Vincular","categoria_id":"conjuracao","descricao":"o objeto ou o alvo passa a seguir uma regra própria"},{"id":"controlar","nome":"Controlar","categoria_id":"manipulacao","descricao":"impõe uma ação ou estado a um alvo."},{"id":"marcar","nome":"Marcar","categoria_id":"manipulacao","descricao":"deixa um sinal no alvo que habilita outros efeitos"},{"id":"excecao","nome":"Exceção","categoria_id":"especializacao","descricao":"efeito que não cabe nos outros tipos; só Especialista, definido com o mestre"}],"afinidade_custo":[{"afinidade":100,"permitido":true,"acrescimo_pa":0,"grau_maximo":null},{"afinidade":80,"permitido":true,"acrescimo_pa":1,"grau_maximo":"forte"},{"afinidade":60,"permitido":true,"acrescimo_pa":2,"grau_maximo":"moderado"},{"afinidade":40,"permitido":true,"acrescimo_pa":4,"grau_maximo":"menor"},{"afinidade":0,"permitido":false,"acrescimo_pa":0,"grau_maximo":null}],"graus":[{"id":"menor","nome":"Menor","exemplos":"utilidade, sondagem, +1d6 de dano","custo_pa":2},{"id":"moderado","nome":"Moderado","exemplos":"+2d6 de dano, controle por 1 troca, proteção sólida","custo_pa":4},{"id":"forte","nome":"Forte","exemplos":"+3d6, controle prolongado, área","custo_pa":8},{"id":"extremo","nome":"Extremo","exemplos":"comando direto, anulação, efeito que ignora defesa","custo_pa":15}],"condicoes":[{"id":"leve","nome":"Leve","exemplos":"gesto, palavra, material comum","reducao_pa":1},{"id":"moderada","nome":"Moderada","exemplos":"material específico, alvo em estado específico, se desfaz em certa situação","reducao_pa":2},{"id":"severa","nome":"Severa","exemplos":"só contra certo grupo, exige ritual, põe o usuário em risco","reducao_pa":4}],"custo_minimo":1},"dano_base":[{"id":"desarmado","nome":"desarmado","dado":"1d3","soma_bonus_dano":true},{"id":"faca","nome":"faca","dado":"1d4","soma_bonus_dano":true},{"id":"espada_ou_machado","nome":"espada ou machado","dado":"1d8","soma_bonus_dano":true},{"id":"arremesso","nome":"arremesso","dado":"1d4","soma_bonus_dano":true},{"id":"pistola","nome":"pistola","dado":"1d10","soma_bonus_dano":false},{"id":"fuzil","nome":"fuzil","dado":"2d6","soma_bonus_dano":false}],"formulas":{"atributos":[{"id":"vida","nome":"Vida (PV)","expressao":"50 + vigor/2 + forca/5","arredondamento":"baixo","se_zerar":"inconsciente e morrendo; teste de Vigor por turno","nota":""},{"id":"pe","nome":"Pontos de Esforço (PE)","expressao":"(presenca + atletismo)/5","arredondamento":"baixo","se_zerar":"—","nota":""},{"id":"aura","nome":"Aura (PA)","expressao":"desperto * (intuicao + ren)/2","arredondamento":"baixo","se_zerar":"aura esgotada: sem Ten, Ren ou Fluxo","nota":"não desperto = 0"},{"id":"fluxo","nome":"Fluxo","expressao":"desperto * MAX(1; ren/10)","arredondamento":"baixo","se_zerar":"—","nota":"mínimo 1 para usuários"},{"id":"rd_ten","nome":"RD do Ten","expressao":"ten/20","arredondamento":"baixo","se_zerar":"—","nota":"dobra contra ataques sem aura"},{"id":"bonus_dano","nome":"Bônus de dano","expressao":"forca/10","arredondamento":"baixo","se_zerar":"","nota":""}],"dificil":{"expressao":"pericia/2","arredondamento":"baixo"},"extremo":{"expressao":"pericia/5","arredondamento":"baixo"}},"constantes":{},"criacao":{"pontos_pericia":450,"maximo_por_pericia":75,"maximo_aplica_a":"total","bonus_origem":15,"pontos_nen":60,"nen_so_basicas":true,"maximo_por_tecnica":60,"tecnicas_avancadas":0,"habilidades_hatsu":2,"habilidades_gerais":null,"nao_desperto_bonus_pericia":100},"gerador":{"provisorio":true,"peso_base":0.6,"peso_origem":2,"passo":5,"niveis":[{"id":"ameaca_1","nome":"Ameaça 1","pontos_pericia":250,"maximo_por_pericia":60,"pontos_nen":30,"maximo_por_tecnica":40,"tecnicas_avancadas":0,"grau_hatsu":"menor"},{"id":"ameaca_2","nome":"Ameaça 2","pontos_pericia":450,"maximo_por_pericia":75,"pontos_nen":60,"maximo_por_tecnica":60,"tecnicas_avancadas":0,"grau_hatsu":"moderado"},{"id":"ameaca_3","nome":"Ameaça 3","pontos_pericia":650,"maximo_por_pericia":85,"pontos_nen":100,"maximo_por_tecnica":70,"tecnicas_avancadas":1,"grau_hatsu":"forte"},{"id":"ameaca_4","nome":"Ameaça 4","pontos_pericia":900,"maximo_por_pericia":95,"pontos_nen":150,"maximo_por_tecnica":80,"tecnicas_avancadas":2,"grau_hatsu":"extremo"}],"focos":[{"id":"luta","nome":"Luta","pesos":{"luta":6,"esquiva":4,"forca":4,"vigor":4,"agilidade":3,"atletismo":3,"armas_brancas":2,"percepcao":2,"vontade":1,"ten":3,"ren":3,"zetsu":1,"ko":3,"ken":3,"ryu":2,"shu":1}},{"id":"furtividade","nome":"Furtividade","pesos":{"furtividade":6,"agilidade":4,"prestidigitacao":3,"percepcao":3,"esquiva":2,"enganacao":2,"rastreamento":2,"intuicao":2,"arremesso":1,"zetsu":4,"ten":1,"ren":1,"in":3,"gyo":2,"en":1}},{"id":"social","nome":"Social","pesos":{"persuasao":5,"enganacao":4,"presenca":4,"negociacao":4,"intuicao":3,"intimidacao":2,"submundo":2,"documentacao":1,"idiomas_outras":1,"ten":2,"ren":1,"zetsu":2,"gyo":2,"in":2}},{"id":"suporte","nome":"Suporte","pesos":{"medicina":6,"percepcao":3,"intuicao":3,"tecnologia":3,"documentacao":2,"ciencias":2,"vontade":2,"sobrevivencia":2,"fauna_e_flora":1,"ten":3,"ren":2,"zetsu":1,"gyo":2,"en":2}},{"id":"controle","nome":"Controle","pesos":{"vontade":5,"intuicao":4,"percepcao":3,"intimidacao":3,"presenca":2,"enganacao":2,"investigacao":2,"armas_de_fogo":1,"ren":3,"ten":2,"zetsu":1,"en":3,"gyo":2,"shu":2}}]}}$j$::jsonb,
  $t$Versão inicial, extraída do documento de regras. Tabela do gerador provisória.$t$, true
) on conflict do nothing;

insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$como-rolar$t$, $t$Como rolar$t$, $t$Todo teste é **1d100 igual ou menor que o valor** da perícia. O resultado tem quatro níveis:

| Nível | Condição | Exemplo (perícia 60%) |
|---|---|---|
| Extremo | até 1/5 do valor ou 20% (ou 01) | 01–12 |
| Difícil | até 1/2 do valor ou 50% | 13–30 |
| Normal | até o valor | 31–60 |
| Falha | acima do valor (96–100 sempre falha) | 61–100 |

- **Teste oposto:** vence o nível mais alto. Empate em sucesso: vence o maior valor de perícia. Empate em falha: ninguém acerta.
- **Dado de bônus:** rola um dado extra e fica com o menor. **Dado de penalidade:** fica com o maior. Bônus e penalidade se anulam um a um; máximo de 2 dados de diferença do teste normal (ou seja, dois dados de bônus ou dois dados de penalidade).$t$, $t$sistema$t$, 1, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$pericias$t$, $t$Perícias$t$, $t$As perícias refletem as capacidades do personagem. Força, Agilidade, Vigor, Medicina, Pilotagem e Gastronomia são exemplos de perícias, todas elas indo de um número entre 1% e 85% inicialmente.

### Perícias gerais

O valor entre parênteses é a base que todo personagem já tem.

{{tabela:pericias}}

**Submundo** cobre máfia, mercado negro e leilões; **Fauna e Flora** cobre bestas mágicas e fauna perigosa; **Documentação** cobre procura, escrita e organizações de arquivos e documentos.

**Dano base:** desarmado 1d3 + Força/10 · faca 1d4 + Força/10 · espada ou machado 1d8 + Força/10 · arremesso 1d4 + Força/10 · pistola 1d10 · fuzil 2d6. Caso tenha nen pode aumentar o dano utilizando sua aura.

### Origens

A Origem dá **+15 em cada uma das suas 8 perícias** e diz de onde o personagem veio.

{{tabela:origens}}$t$, $t$sistema$t$, 2, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$atributos$t$, $t$Atributos$t$, $t$Os atributos são derivados das perícias: treinar o corpo e o Nen é o que aumenta os tanques. Arredonde tudo para baixo e recalcule quando a perícia evoluir.

{{tabela:atributos}}

**Gastos de Aura:** o **Fluxo** é quanto você move por troca entre **Ataque** (+2 de dano por ponto) e **Defesa** (+2 de RD por ponto); os pontos usados saem do total de PA. O Hatsu também consome PA (ver Hatsu). Recuperação: Ren/10 por turno parado em Ten ou Zetsu, sem agir; tudo com 1 hora de descanso.

**Não usuário de Nen:** PA 0, não enxerga aura, não rola defesa contra Hatsu, e os ataques dele contam como "sem aura" (a RD do Ten do alvo dobra).$t$, $t$sistema$t$, 3, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$janken-o-confronto$t$, $t$Janken: o confronto$t$, $t$Toda troca de um conflito que envolva um personagem de jogador, PJ contra NPC ou PJ contra PJ, começa com um pedra, papel e tesoura de verdade, em tempo real entre os participantes.

{{tabela:janken}}

**Explicação:** O janken não limita a ação realizada pelo personagem, apenas mostra como ele está realizando essa mesma ação. Três personagens podem fazer a mesma ação de diferentes formas, e narrativamente é o que janken está representando.

### Ações por turno

Em cada turno o personagem tem **3 ações**. Todas são iguais: atacar, mover ou pegar algo na mochila por exemplo gastam uma ação cada (habilidades podem variar, mas vem especificando na descrição). Não existe ação de movimento, de ataque ou de reação separada.

### Reações

As respostas a ações são resolvidos no dado contra dado. Porém, caso não tenha mais ações quando receber o ataque o defensor recebe uma penalidade.

Existem 3 opções de reações:

1. Esquivar: Usa a perícia de Esquiva para fazer o teste contra o atacante, em caso de empate o defensor ganha.
2. Bloquear: Utiliza a perícia Vigor para fazer o teste contra o atacante, recebendo Vigor/10 de RD, e em caso de empate o atacante ganha.
3. Contra ataque: Utiliza a perícia Luta para fazer o teste contra o atacante, causando dano de um ataque, em caso de empate o atacante ganha, e esse tipo de reação só pode ser usado caso a pessoa ainda tenha ações na rodada.

### Ordem de um turno

1. O mestre descreve a cena e as condições ativas.
2. Todos mostram a mão ao mesmo tempo. Quem jogou a mão natural do seu tipo de Nen ativa o **Estilo**, ganhando ou perdendo.
3. Resolve o triângulo individualmente por ação.
4. Aura: o perdedor do Janken declara a distribuição do Fluxo primeiro; o vencedor declara depois, já sabendo. Em empate, todos revelam juntos, e em caso de combate em grupo, a ordem de Fluxo é mostrada da pessoa com mais derrotas para o com menos derrotas em mãos do Janken.
5. Ações e testes necessários na ordem de iniciativa; o vencedor do Janken rola com 1 dado de bônus quando o teste for contra o oponente.

### Iniciativa

A iniciativa desse sistema é o que é comumente chamada de "iniciativa pipoca". Ela consiste em uma pessoa que fizer sentido na cena ou por um teste de Agilidade começar o combate e, antes de cada ação, declarar quem vai ser o próximo a jogar.

### O que cada resultado dá

- **Vencer o Janken:** 1 dado de bônus e ver a aura do oponente antes de declarar a sua. 
- **Jogar a mão natural do seu tipo:** ativa o Estilo do tipo naquela troca, **independentemente do resultado do Janken**. (explicado melhor em "Estilos" mais abaixo)

### Declarar a distribuição

Na troca, cada lado divide o próprio Fluxo entre **Ataque** (+2 de dano por ponto, se o golpe acertar) e **Defesa** (+2 de RD por ponto, contra o que acertar você nessa troca) e diz os números. Com Fluxo 5, declarar 4/1 é 4 pontos em Ataque e 1 em Defesa. Quem declara depois já sabe a divisão do outro: contra um 4/1, pode ir 0/5 para anular quase todo o dano, ou 5/0 para atropelar uma defesa baixa. Por isso perder o Janken pesa mesmo sem dado de penalidade: você se expõe primeiro. O Ryu permite mover pontos depois que as duas declarações estão feitas.

Cada um conta quantos confrontos perdeu no turno. A declaração vai de quem mais perdeu para quem menos perdeu, em voz alta. Quem tem a mesma contagem declara ao mesmo tempo, em segredo, e revela junto. Exemplo: Em um combate entre 3x3, se de um lado uma delas jogou Pressão e duas jogaram Leitura, e do outro três jogaram Trama, quem começaria declarando seria a pessoa que jogou Pressão, seguida dos três que jogaram Trama e por último os dois que jogaram Leitura.

### Empates

Havendo empate, os dois mostraram a mesma mão (mãos diferentes sempre têm um vencedor). Sem desempate, ninguém ganha dado de bônus e todos declaram a aura em segredo e ao mesmo tempo. **Ganhar o empate** é ser tratado como vencedor do Janken: dado de bônus e ver a aura do outro antes de declarar a sua. O direito vem de um desempate, que geralmente é de algo externo ou único do personagem (um Estilo ou uma habilidade que diga que vence empates ou habilidades). Se os dois lados têm desempate na mesma mão, os direitos se anulam e o empate volta a ser cego. O desempate decide só quem venceu o Janken, nunca o próprio teste.

### Estilos: a mão natural de cada tipo

O Estilo é o jeito de lutar que o tipo de Nen dá de graça, mas só quando o personagem joga a mão natural dele, o que o torna previsível. É o dilema central: fazer o que você faz de melhor sabendo que o oponente pode prever, ou abrir mão do Estilo para contrariar o estilo dele.

{{tabela:tipos_nen}}

Cada personagem tem apenas o Estilo do próprio tipo. Descobrir o tipo de Nen do oponente é informação de combate direta: revela qual mão ele tem incentivo de jogar.

### Condições de cena

Condição de cena é um fato concreto do lugar como o corredor ser estreito, as luzes estão apagadas, o chão é de lama, que o mestre traduz em regra. Ela vale para todo mundo que está ali; o que pega uma pessoa só é um estado (ver Estados do personagem).

Ela pode ser visível, anunciada junto com a descrição da cena, ou escondida, e aí só aparece com Percepção, Investigação, En, ou da pior forma possível.

**Como virar regra.** Toda condição responde três perguntas, e nenhuma delas pede número novo:

- **Quem ela ajuda?** 1 dado de bônus, numa perícia nomeada.
- **Quem ela atrapalha?** 1 dado de penalidade, numa perícia nomeada.
- **O que ela cobra?** Uma ação a mais para atravessar, um teste para agir dentro dela, ou um estado para quem falhar.

Vale o teto de sempre: no máximo 2 dados de diferença, e bônus e penalidade se anulam um a um. Condição não mexe no valor da perícia. Ela mexe nos dados, nas ações e nos estados.

{{tabela:condicoes_cena}}

**Criar, mudar e destruir.** Qualquer um gasta uma ação e um ato concreto para mexer no cenário: apagar a luz, derrubar a estante, furar o cano, empurrar a mesa contra a porta. O mestre diz na hora o que aquilo custa. Alguns Estilos de Nen fazem isso de graça (ver Estilos). Mexer no ambiente costuma render mais que um ataque: o ataque tira Vida de um, a condição muda o resto da luta para todos.$t$, $t$sistema$t$, 4, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$cenarios-de-conflito$t$, $t$Cenários de conflito$t$, $t$O Janken é o mesmo em qualquer conflito; o que muda é o que cada mão significa na cena e quais condições se aplicam.

### Duelo individual

A troca padrão, como descrita acima. O duelo longo vira uma conversa: cada mão jogada ensina algo sobre o oponente, e a tendência de cada um vai ficando visível sem teste nenhum, é a leitura acontecendo na mesa, entre os jogadores.

### Combate em grupo

Cada participante escolhe uma mão por troca. Quem é alvo de vários mostra **uma única mão contra todos**: dá para contrariar um agressor, não todos, e estar em menor número é perigoso por natureza, sem precisar de regra extra. Aliados podem combinar mãos abertamente na interpretação antes de mostrar ("eu pressiono, você arma"), mas falar é informação: o inimigo ouve. Além disso, a mecânica de distribuição de fluxo é mais complexa, sendo declarado a ordem por quantidade de derrotas, ou seja, quem perdeu mais "mãos" no Janken declara primeiro, e vai nessa ordem até quem perdeu menos, em caso de empate segue a mecânica de empate e é declarado junto, e o dado bônus do Janken é só contra quem o jogador ganhou individualmente.

### Emboscada

Quem foi surpreendido perde o Janken naturalmente sem nem jogar, mostra a distribuição do fluxo primeiro e recebe o dado bónus nessa primeira troca, o emboscador joga já sabendo. Zetsu, In e Furtividade criam a emboscada; En, Percepção e Intuição a evitam. Contra um não usuário, um usuário em Zetsu é praticamente indetectável.

### Uso de ambiente

As condições de cena são parte do campo de batalha: o Manipulador cria novas com o Domínio, o Intensificador as destrói com o Esmagar, e qualquer um pode montar uma condição nova com uma ação concreta como apagar as luzes, derrubar uma estante, inundar o chão. Mudar o ambiente é mudar as condições do campo de batalha.

### Usuário de nen contra não usuário

O não usuário não enxerga aura: uma Trama feita com Hatsu não perde para a Leitura dele (vira empate), ele não rola defesa contra Hatsu e a RD do Ten dobra contra os golpes dele. Ele ainda pode vencer trocas e fazer perguntas sobre comportamento, só não sobre Nen. Emboscada, veneno e armas pesadas são o caminho dele.

### Perseguição, Furtividade e Negociação & Interrogatório

O Janken funciona normalmente, porém geralmente esse tipo de situação não é finalizada com apenas um teste. Cada personagem e situação trás uma dificuldade diferente para cada cena, e essa dificuldade é refletida em níveis. Os níveis vão de 1 a 5, e cada nível a mais representa maior dificuldade de se lidar com a situação. Os testes são utilizados para alterar esses níveis e preferencialmente antes do rp, tendo em vista que um teste ruim pode interferir diretamente na interpretação.
Exemplo: O grupo está tentando entrar sem serem notados em um local com guardas, e para isso vão usar furtividade, nessa situação os guardas estão cansados de uma longa jornada e por isso não estão muito atentos, por isso o mestre decide que estão no nível 2; caso pulem o muro para entrar e falhem no primeiro teste, eles não são vistos necessariamente, mas os guardas ouvem alguma coisa e por isso estão mais atentos do que antes, passando para o nível 3.
Exemplo 2: O grupo está tentando negociar com um vendedor para um desconto na compra de um item, mas o vendedor está de muito mau humor, então o mestre decide que está no nível 4; Ao precisar de um teste de Negociação e passar, eles não convencem o vendedor imediatamente, mas sim tornam ele mais amistoso diminuindo a dificuldade dele para nível 3.$t$, $t$sistema$t$, 5, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$estados-do-personagem$t$, $t$Estados do personagem$t$, $t$Condição de cena é um fato do ambiente e vale para todo mundo que está nele. Estado é o que pegou o corpo de uma pessoa: dura pouco, tem saída e sai da ficha quando acaba. Armas, habilidades, Hatsu e o próprio ambiente podem aplicar estados, e o mesmo estado vale igual, venha de onde vier.

Como funcionam: um estado não se acumula com ele mesmo, e aplicar de novo só renova a duração. Dados de penalidade de estados diferentes somam, respeitando o teto de 2. Sair de um estado com ação gasta uma das 3 ações da troca. Nenhum estado desliga o Ten sozinho: a RD continua, a menos que o estado diga o contrário.

{{tabela:estados}}$t$, $t$sistema$t$, 6, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$as-tecnicas-de-nen-uma-a-uma$t$, $t$As técnicas de Nen, uma a uma$t$, $t$A maioria das técnicas é representada por uma perícia de Nen separada, com a própria porcentagem. As três básicas (Ten, Zetsu e Ren) começam em 10 ao despertar; as avançadas começam bloqueadas e, quando liberadas (ver Evolução), começam em 5. Não despertos têm 0 em todas e não podem nem tentar.

### Ten (básica)

Manter a aura colada ao corpo. É a defesa passiva: dá a **RD do Ten** (Ten/20, dobrada contra ataques sem aura) e segura o envelhecimento da aura. Fica ativo o dia inteiro sem teste para quem treinou; teste só quando pego de surpresa, dormindo ou à beira da inconsciência. Sem custo.

### Zetsu (básica)

Fechar a aura por completo. A presença some: é a perícia de ocultar-se de En e Gyo, diferente da Furtividade comum. Também é o estado de recuperação (Ren/10 de PA por troca parado). O preço: RD do Ten vira 0, e levar um golpe com aura em Zetsu é brutal, ele demora a voltar e por isso o Ten só volta após o turno virar. Sem custo.

### Ren (básica)

Expandir e sustentar a aura. Define o tanque de abastecimento de aura (**PA**) nos atributos e **Fluxo = Ren/10**. O teste de Ren também serve para intimidar com pressão de aura (oposto à Vontade do alvo, contra não usuários a maioria simplesmente congela ou foge) e é o teste de treino para liberar técnicas avançadas.

### Hatsu (sem perícia)

A vazão da aura em efeito próprio. O Hatsu é o conjunto de habilidades do personagem, criadas pelo mestre junto com o jogador (ver a seção Hatsu). Cada habilidade geralmente usa a perícia da ação que ela modifica e paga em PA, então treinar a perícia da ação melhora a habilidade.

### Gyo (avançada) — 1 PA por turno

Concentrar aura nos olhos. Enxerga aura, In e Hatsu ocultos: é o teste de para **encontrar atividades de Nen escondidas** e o oposto direto do In. Sem Gyo, um Hatsu escondido simplesmente não existe para você.

### In (avançada) — 1 PA por turno

Ocultar a própria aura sem fechar o fluxo, um Zetsu parcial e muito mais difícil. Esconde um Hatsu ativo ou uma habilidade específica como Shu por exemplo. Oposto ao Gyo do observador.

### En (avançada) — 2 PA por turno

Esticar o Ten num raio ao redor: sente posição, movimento e detalhes de tudo dentro de **En/2 metros**. Anula emboscadas, revela Zetsu imperfeito e é a melhor leitura de ambiente que existe. Raríssimo: exige mestre ou situação-limite para liberar.

Dentro do En, os inimigos que quiserem se esconder devem fazer um teste de Zetsu para se manterem despercebidos:
- Parado: DT Difícil;
- Se movendo: DT Extremo;
- Agindo com aura (atacar, usar hatsu, shu...): Não tem teste, é notado imediatamente.

### Shu (avançada) — 1 PA por objeto por turno

Envolver um objeto com a própria aura: a arma vira extensão do corpo. O objeto recebe os pontos de Ataque do Fluxo como dano (+2 por ponto). É o que separa "uma faca" de "a faca de um usuário de Nen".

### Ko (avançada) — todo o Fluxo

Tudo num ponto só: o Fluxo inteiro vai para o ataque ou para a defesa **dobrando o dano ou o RD recebido**, e o resto do corpo fica com RD 0, inclusive a do Ten. Exige teste de Ko; na falha, a aura é gasta e o golpe sai como ataque normal.

### Ken (avançada) — via Fluxo

O Ren de batalha: defesa reforçada e uniforme. Teste no início da troca; sucesso dá **Fluxo +2**, mas a distribuição fica travada em metade/metade. É a escolha de quem perdeu o Janken e não quer dar brecha: previsível, sem ponto fraco.

### Ryu (avançada) — teste por turno

Mover a aura em tempo real. Depois que as distribuições foram declaradas, um teste de Ryu move **1 ponto (Sucesso Normal), 2 (Sucesso Difícil) ou 3 (Sucesso Extremo)** entre Ataque e Defesa. É a defesa de quem declarou primeiro: um Ryu alto reduz o custo de perder o Janken. Essa habilidade não pode ser usada caso o jogador tenha usado o Ko ou o Ken.$t$, $t$sistema$t$, 7, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$hatsu-criando-habilidades$t$, $t$Hatsu: criando habilidades$t$, $t$O Hatsu é a parte artesanal da ficha, e **só o mestre cria habilidades**. O jogador traz a ideia (o que o personagem quer conseguir fazer e em que situação); o mestre transforma a ideia em regras, define as características, o grau, o custo e as condições, e só então a habilidade entra na ficha. O jogador não escreve, não calcula nem altera habilidades sozinho, e o mestre pode recusar ou ajustar uma ideia para o equilíbrio da campanha.

### Passo a passo do mestre

1. O jogador conta a ideia: o que o personagem quer conseguir e quando pretende usar.
2. O mestre escolhe a **ação base**, que define a perícia do teste.
3. O mestre escolhe as **características** (o que o Nen muda na ação) e o **grau** do efeito.
4. O mestre soma o custo: o custo do grau mais o acréscimo de afinidade de cada característica, e confere o teto de grau.
5. Jogador e mestre combinam as **condições** (e o Juramento, se houver) que reduzem o custo.

### Características

A característica é o que o Nen faz com a ação. Cada característica pertence a um tipo, e é isso que liga o Hatsu ao tipo de Nen do personagem: uma habilidade pode misturar características de tipos diferentes, e o custo reflete a mistura. Exemplo: um Intensificador que quer "lançar" o soco usa Reforçar (Intensificação, o próprio tipo) mais Lançar (Emissão, tipo vizinho).

{{tabela:hatsu_caracteristicas}}

### Afinidade: custo extra e teto de grau

A afinidade compara o tipo do personagem com o tipo de **cada característica**, pelo hexágono (Intensificação → Transmutação → Conjuração → Especialização → Manipulação → Emissão → volta): o próprio tipo 100% · vizinhos 80% · dois passos 60% · oposto 40% · Especialização 0% para quem não é Especialista. Ela não multiplica teste nenhum: ela mexe no custo e no teto de grau. Criar fora do próprio tipo é permitido, mas drena mais aura e nunca chega ao nível de quem tem aquele tipo como principal.

{{tabela:hatsu_afinidade}}

Cada característica soma o próprio acréscimo, e o grau máximo da habilidade é o da característica menos afim.

### Custo por grau de efeito

{{tabela:hatsu_graus}}

**Custo final** = custo do grau + acréscimos de afinidade − reduções das condições (mínimo 1 PA). Custo por uso; efeitos contínuos pagam por troca ou por hora, conforme o efeito.
Essa é a base caso precise, mas é maleável

### Condições e Juramentos

Restrições barateiam ou fortalecem a habilidade. Cada condição dá **um** dos dois: reduzir o custo em PA ou subir um degrau de potência sem subir o custo.

{{tabela:hatsu_condicoes}}

Custo mínimo: 1 PA. **Juramento** é a aposta máxima: registra na ficha o preço declarado da quebra (perder o Hatsu por um ano, perder o Nen, morrer), que não é negociável depois. Em troca, a habilidade ignora o teto de grau da afinidade e permite um efeito um grau acima do teto, ou potência extrema dentro do grau.

### Regras de criação

1. **Toda habilidade precisa de um uso fora de combate**, definido na criação.
2. **Toda condição precisa ser verificável na mesa.** "Só funciona contra quem odeio" não vale; "só funciona em quem já viu a habilidade" vale. Condição que nunca incomoda não reduz nada.
3. **Quem sabe, anula.** Condição descoberta (Leitura, Gyo, informação) pode ser contornada, negada ou atacada. Poder barato é poder cheio de condições — e condições são o que a Leitura revela.
4. **Quantas habilidades de Hatsu o personagem tem é decisão do mestre; duas é um bom número para quem acabou de despertar**. Habilidade nova é criada pelo mestre durante a campanha, depois de um treino ou de um evento que a justifique.
5. **In esconde a ativação;** sem Gyo ou En, o alvo nem sabe que um Hatsu entrou na troca. Contra não usuários, não existe defesa.
6. **O mestre tem a palavra final** sobre características, grau, custo e condições. Uma habilidade que se mostrar desequilibrada na mesa pode ser revista pelo mestre junto com o jogador.

### Exemplos de habilidades para o mestre

Pontos de partida: copie, ajuste custo e condições à campanha. Os custos estão calculados para o tipo indicado; para outro tipo, recalcule a afinidade de cada característica.

**Simples** (uma característica, quase sem condições):

| Habilidade (tipo do usuário) | Teste | Características | Grau · PA | Mão | Efeito e uso fora de combate |
|---|---|---|---|---|---|
| **Punho de Ferro** (Intensificador) | Luta | Reforçar | Menor · 2 | Pressão | O golpe causa +1d6 de dano. Fora de combate: quebrar madeira, gelo e portas trancadas |
| **Disparo de Aura** (Emissor) | Arremesso | Lançar | Menor · 2 | Pressão | Atira uma bola de aura que causa 1d6, sem arma nem munição. Fora de combate: sinalizar à distância e derrubar objetos pequenos |
| **Braço Elástico** (Transmutador) | Luta | Alterar | Menor · 2 | Pressão | O braço estica até 5 m e o golpe alcança quem está longe. Fora de combate: pegar objetos fora de alcance e atravessar vãos |
| **Corda de Aura** (Conjurador) | Luta | Materializar | Moderado · 3 (4 −1) | Trama | Cria uma corda de 10 m que prende o alvo; para se soltar, ele testa Força. Condição leve: a corda só existe enquanto o personagem a segura. Fora de combate: escalar, atravessar abismos e amarrar cargas |
| **Selo de Rastreio** (Manipulador) | Arremesso | Marcar | Menor · 2 | Trama | O alvo atingido fica marcado e o personagem sente a direção dele até 1 km. Fora de combate: seguir pessoas, veículos e cargas |

**Complexas** (várias características, condições e Juramento):

**Punho Carregado** (Intensificador, Experiente ou acima)

- Teste: Luta · Mão: Pressão · Características: Reforçar + Acumular (as duas do próprio tipo, sem acréscimo).
- Grau Forte, 8 PA. Condições: gastar a troca anterior parado, só acumulando e sem atacar (moderada, −2); anunciar o golpe em voz alta (leve, −1). Custo final: **5 PA**.
- Efeito: depois de uma troca inteira acumulando (mão de Leitura, sem atacar), o próximo golpe ganha +3d6 de dano.
- Fora de combate: carregar um golpe para abrir portões blindados e paredes de cofre.
- Para o mestre: a condição é uma fraqueza de verdade. Quem lê "ele está acumulando" (Leitura ou Gyo) joga Trama ou muda de alvo, e o golpe sai fraco.

**Corrente do Juramento** (Conjurador, Veterano ou acima)

- Testes: Arremesso para acertar e Ren contra a Vontade do alvo para prender · Mão: Trama.
- Características: Materializar (Conjuração, 100%) + Controlar (Manipulação, 60% para um Conjurador: +2 PA).
- Grau Extremo, 15 + 2 = 17 PA. Condições: só contra membros de um grupo declarado na ficha (severa, −4); a corrente precisa tocar o alvo (moderada, −2). Custo final: **11 PA**.
- Juramento: quebrar a regra do grupo faz perder o Nen. É ele que permite o grau Extremo apesar do teto de Moderado da afinidade de 60%.
- Efeito: a corrente prende o alvo e impede o uso de Nen enquanto durar a prisão.
- Fora de combate: a corrente reage à presença de membros do grupo, o que serve para detectar infiltrados.
- Para o mestre: o preço é real (uma Leitura Extrema revela o Juramento). O poder é enorme contra o grupo declarado e quase inútil contra o resto.

**Contrato do Ladrão** (Especialista, Veterano ou acima)

- Teste: Intuição · Mão: Leitura · Característica: Exceção (Especialização, 100%).
- Grau Extremo, 15 PA. Condições: só copia habilidades que viu em uso e entendeu com uma Leitura Extrema (moderada, −2); a cópia dura uma cena e some ao copiar outra (severa, −4). Custo final: **9 PA**.
- Efeito: o mestre cria uma versão temporária da habilidade vista na ficha do personagem, com teste, custo de PA e condições da original.
- Fora de combate: entender como uma habilidade funciona só de vê-la sendo usada.
- Para o mestre: o mestre decide se uma habilidade Extrema pode ser copiada e quais condições a cópia herda.

Um kit completo de quatro habilidades de Manipulação (marca, comando, rastreio e passiva) está na ficha da Ivana.$t$, $t$sistema$t$, 8, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$habilidades-gerais$t$, $t$Habilidades gerais$t$, $t$Habilidade geral é o que o personagem aprendeu a fazer com o corpo e com a cabeça, sem aura nenhuma. Quem não despertou pega as mesmas que um usuário de Nen pega: custam PE e ação, não PA. O Hatsu continua sendo o espaço da aura, criado pelo mestre com o jogador; a habilidade geral o jogador escolhe sozinho desta lista.

A habilidade não dá permissão, dá vantagem. Qualquer um tenta desarmar, agarrar ou derrubar, desde que a ação faça sentido na cena, e rola a mesma perícia no mesmo teste oposto. O que a habilidade dá é o acabamento: o estado que fica, a ação que ela economiza, o dado de bônus. Sem a habilidade o improviso acontece e para aí, na versão mínima: a arma cai aos pés do alvo em vez de voar longe, você prende alguém mas fica preso junto, e não dá para gastar PE para melhorar o efeito. Não acrescente dado de penalidade só por não ter a habilidade: a porcentagem da perícia já mede o treino, e cobrar duas vezes pune quem subiu a perícia.

O que não se improvisa é o que mexe na regra: ganhar empate de Janken, declarar o Fluxo depois do vencedor, responder sem gastar ação. Essas só acontecem com a habilidade na ficha.

Requisito é a perícia que a habilidade exige, e custo é o que ela cobra por uso. Quantas habilidades cada personagem tem é decisão do mestre, anotada na ficha.

{{tabela:habilidades}}$t$, $t$sistema$t$, 9, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$criacao-de-personagem$t$, $t$Criação de personagem$t$, $t$Escolha a Origem (+15 em cada uma das 8 perícias dela) e distribua os pontos de criação. Pontos de perícia compram acima da base, 1 por 1, em qualquer perícia. Pontos de Nen seguem a mesma ideia.

{{tabela:criacao}}

Esses números são o começo padrão, de quem acabou de despertar. Para abrir uma campanha com gente mais rodada, o mestre sobe os pontos e os tetos e diz quantas técnicas avançadas e quantas habilidades de Hatsu cada um já traz. Um personagem não desperto recebe +100 pontos de perícia, mas tem Nen 0, PA 0 e nenhuma habilidade.$t$, $t$sistema$t$, 10, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$evolucao$t$, $t$Evolução$t$, $t$O personagem evolui pelo que usa, em três caminhos: uso em cena, treino e marcos de arco.

### 1. Uso em cena (marcas)

- Fracasso em um teste **com consequência real** marca a perícia. Um Extremo (100 no dado) marca mesmo em testes menores.
- Técnicas de Nen também marcam quando usadas **sob pressão**: o Nen cresce no limite. Mesma ideia das perícias normais.
- Máximo de 1 marca por perícia por sessão.

### 2. Treino (tempo livre)

- Cada semana de treino dedicado dá uma vantagem em uma perícia temporária ou ajuda no aprendizado dela com as marcas; ao descansar, o jogador pode escolher uma perícia para treinar, e dentro desse treinamento pode escolher uma entra duas opções.
- Opção 1: pode treinar a perícia para uma situação próxima, recebendo 10 pontos nela até o final da sessão ou até descansar novamente.
- Opção 2: pode treinar a perícia focando no aprendizado, dessa forma, ao ganhar um ponto do uso de cena, recebe mais um pelo treinamento.

### 3. Marcos de arco

Ao fim de cada arco, escolha **um**:

- +10 pontos livres de perícia (respeitando o máximo por perícia), ou
- liberar uma técnica avançada sem teste, ou
- criar uma habilidade de Hatsu nova (se o mestre abrir uma vaga, criada por ele junto com o jogador), ou
- refinar uma habilidade existente: −1 PA de custo (mínimo 1) ou subir um degrau de potência dentro do teto.

A cada 2 ou 3 marcos, o mestre pode subir os tetos: o máximo por perícia, o máximo por técnica de Nen, o número de avançadas liberadas e o de habilidades de Hatsu.$t$, $t$sistema$t$, 11, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$o-mundo$t$, $t$O mundo de Hunter x Hunter$t$, $t$## Um mundo parecido com o nosso

Hunter x Hunter se passa num mundo moderno: cidades grandes, trens, aviões, celulares, internet, governos, bancos e máfias. A diferença está nas bordas do mapa. Ainda existem florestas que ninguém atravessou, ruínas de povos esquecidos, feras que nenhum zoológico conhece e tesouros que valem mais que cidades inteiras.

É nesse espaço, entre o que o mapa mostra e o que ele esconde, que trabalham os Hunters.

## Os Hunters

Hunter é quem tem a licença da Associação Hunter. O exame acontece uma vez por ano, é perigoso e reprova quase todo mundo; há quem morra tentando. Por isso a licença vale tanto: abre áreas proibidas, arquivos restritos e serviços públicos, e vale uma fortuna no mercado negro. Quem perde a sua dificilmente tem outra.

Cada Hunter escolhe o que caçar: recompensas, criminosos, tesouros, ruínas, feras raras, curas, receitas. Os que se destacam ganham estrelas da Associação, e o nome deles abre portas sozinho.

## O Nen

Todo ser vivo solta aura, uma energia vital, sem perceber. O Nen é a arte de controlá-la. Quem desperta consegue proteger o corpo, sentir intenções, sumir da percepção dos outros e, com treino, criar uma habilidade só sua: o Hatsu.

Quase ninguém sabe que o Nen existe. Ele é ensinado em segredo, de mestre para aprendiz, e a Associação exige que seus Hunters o dominem. A distância entre quem usa Nen e quem não usa é enorme: um golpe carregado de aura derruba quem só treinou o corpo.

Cada pessoa nasce com um tipo de Nen, e as habilidades próximas do próprio tipo saem melhor. Os tipos e as afinidades estão no hexágono da capa e no Sistema.

## Onde o perigo mora

- **Submundo:** máfias controlam leilões, apostas e contrabando nas grandes cidades, e pagam bem a quem resolve problemas sem fazer perguntas.
- **Arenas:** lutadores sobem de andar em andar por dinheiro e fama. Na Arena Celestial, a mais famosa, os andares mais altos são só de quem usa Nen.
- **Regiões selvagens:** florestas, montanhas, pântanos e desertos onde as feras mandam e o mapa acaba.
- **Além do mapa:** o mundo conhecido é uma parte pequena do que existe. O que fica fora dele é proibido e quase lendário.

## Quem são os personagens

Lutadores de arena, caçadores de recompensas, exploradores, mafiosos, cientistas e médicos, ladrões, hackers e gente que faz de tudo um pouco. Alguns já despertaram o Nen; outros nem sabem que ele existe.$t$, $t$mundo$t$, 1, true) on conflict (slug) do nothing;
insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values ($t$a-campanha$t$, $t$A campanha$t$, $t$$t$, $t$campanha$t$, 1, false) on conflict (slug) do nothing;

insert into public.fichas (id, tipo, nome, dono_id, ruleset_id, origem_id, tipo_nen_id, nao_desperto, pericias, pericias_nen, habilidades, hatsu, extra, nivel_ameaca, tags, notas, publico) values ('f0000000-0000-4000-8000-000000000001', $t$npc$t$, $t$Dario Brasa$t$, null, 'a0000000-0000-4000-8000-000000000001', $t$mafioso$t$, null, true, $j${"luta":35,"forca":30,"vigor":30,"intimidacao":20,"armas_de_fogo":30,"armas_brancas":20,"esquiva":15,"atletismo":15,"percepcao":10,"submundo":10}$j$::jsonb, $j${}$j$::jsonb, $j$["rasteira","tiro_medido"]$j$::jsonb, $j$[]$j$::jsonb, $j${"idade":"34"}$j$::jsonb, $t$ameaca_1$t$, array[$t$exemplo$t$, $t$capanga$t$, $t$bando-de-oro$t$]::text[], $t$Músculo do bando. Fala pouco e bate primeiro. Some quando o chefe não está olhando.$t$, false) on conflict (id) do nothing;
insert into public.fichas (id, tipo, nome, dono_id, ruleset_id, origem_id, tipo_nen_id, nao_desperto, pericias, pericias_nen, habilidades, hatsu, extra, nivel_ameaca, tags, notas, publico) values ('f0000000-0000-4000-8000-000000000002', $t$npc$t$, $t$Ilse Varga$t$, null, 'a0000000-0000-4000-8000-000000000001', $t$lutador_de_arena$t$, $t$intensificador$t$, false, $j${"luta":45,"esquiva":35,"vigor":50,"forca":40,"percepcao":35,"atletismo":30,"intuicao":30,"agilidade":20,"presenca":10,"vontade":20}$j$::jsonb, $j${"ten":25,"ren":20,"zetsu":15}$j$::jsonb, $j$["golpe_de_abertura","encaixar_o_golpe","leitura_de_guarda"]$j$::jsonb, $j$[]$j$::jsonb, $j${"idade":"29"}$j$::jsonb, $t$ameaca_2$t$, array[$t$exemplo$t$, $t$guarda-costas$t$, $t$bando-de-oro$t$]::text[], $t$Ex-campeã da Arena Celestial, contratada como guarda pessoal de Oro. Hatsu em branco para o mestre escrever.$t$, false) on conflict (id) do nothing;
insert into public.fichas (id, tipo, nome, dono_id, ruleset_id, origem_id, tipo_nen_id, nao_desperto, pericias, pericias_nen, habilidades, hatsu, extra, nivel_ameaca, tags, notas, publico) values ('f0000000-0000-4000-8000-000000000003', $t$fera$t$, $t$Lobo-de-cinza$t$, null, 'a0000000-0000-4000-8000-000000000001', null, null, true, $j${"forca":35,"agilidade":45,"vigor":40,"atletismo":50,"percepcao":45,"rastreamento":55,"luta":35,"furtividade":40,"esquiva":30}$j$::jsonb, $j${}$j$::jsonb, $j$["rastro_frio","arrancada","olho_treinado"]$j$::jsonb, $j$[]$j$::jsonb, $j${"tamanho":"Grande, cerca de 2,5 m do focinho à cauda","habitat":"Florestas de pinheiro e encostas nevadas","comportamento":"Caça em matilha ao entardecer; cerca a presa antes de atacar; evita fogo."}$j$::jsonb, $t$ameaca_2$t$, array[$t$exemplo$t$, $t$matilha$t$, $t$floresta$t$]::text[], $t$Raramente sozinho: aparece em grupos de três a cinco.$t$, false) on conflict (id) do nothing;
insert into public.fichas (id, tipo, nome, dono_id, ruleset_id, origem_id, tipo_nen_id, nao_desperto, pericias, pericias_nen, habilidades, hatsu, extra, nivel_ameaca, tags, notas, publico) values ('f0000000-0000-4000-8000-000000000004', $t$npc$t$, $t$Kazu Renner$t$, null, 'a0000000-0000-4000-8000-000000000001', $t$cacador_de_recompensas$t$, $t$emissor$t$, false, $j${"arremesso":45,"rastreamento":45,"investigacao":45,"percepcao":40,"furtividade":40,"agilidade":50,"esquiva":45,"luta":35,"enganacao":30,"intuicao":30,"vigor":40,"atletismo":35,"submundo":25,"vontade":30}$j$::jsonb, $j${"ten":25,"ren":40,"zetsu":20,"gyo":5}$j$::jsonb, $j$["salva_de_arremessos","sombra","reconstituicao"]$j$::jsonb, $j$[]$j$::jsonb, $j${"idade":"31","licenca":"Hunter de Recompensas (uma estrela)"}$j$::jsonb, $t$ameaca_3$t$, array[$t$exemplo$t$, $t$rival$t$, $t$hunter$t$]::text[], $t$Hunter de uma estrela, sempre um passo à frente do grupo na mesma recompensa.$t$, false) on conflict (id) do nothing;
insert into public.fichas (id, tipo, nome, dono_id, ruleset_id, origem_id, tipo_nen_id, nao_desperto, pericias, pericias_nen, habilidades, hatsu, extra, nivel_ameaca, tags, notas, publico) values ('f0000000-0000-4000-8000-000000000005', $t$npc$t$, $t$Mirela Tosh$t$, null, 'a0000000-0000-4000-8000-000000000001', $t$hacker$t$, null, true, $j${"tecnologia":45,"investigacao":30,"enganacao":35,"submundo":30,"negociacao":30,"percepcao":15,"documentacao":25,"idiomas_outras":25,"prestidigitacao":20,"jogos_e_apostas":20}$j$::jsonb, $j${}$j$::jsonb, $j$["engenharia_reversa","mentira_redonda","preco_real"]$j$::jsonb, $j$[]$j$::jsonb, $j${"idade":"24"}$j$::jsonb, $t$ameaca_1$t$, array[$t$exemplo$t$, $t$informante$t$, $t$bando-de-oro$t$]::text[], $t$Vende a mesma informação para os dois lados. Os 20 pontos em Jogos e Apostas ficaram órfãos quando a perícia saiu do sistema.$t$, false) on conflict (id) do nothing;
insert into public.fichas (id, tipo, nome, dono_id, ruleset_id, origem_id, tipo_nen_id, nao_desperto, pericias, pericias_nen, habilidades, hatsu, extra, nivel_ameaca, tags, notas, publico) values ('f0000000-0000-4000-8000-000000000006', $t$npc$t$, $t$Gaspard Oro$t$, null, 'a0000000-0000-4000-8000-000000000001', $t$mafioso$t$, $t$manipulador$t$, false, $j${"intimidacao":60,"presenca":50,"submundo":50,"negociacao":45,"persuasao":40,"enganacao":35,"intuicao":45,"vontade":50,"armas_de_fogo":25,"percepcao":30,"investigacao":20,"documentacao":15}$j$::jsonb, $j${"ten":30,"ren":35,"zetsu":20,"en":0}$j$::jsonb, $j$["peso_do_nome","ler_a_sala","mao_firme"]$j$::jsonb, $j$[]$j$::jsonb, $j${"idade":"52"}$j$::jsonb, $t$ameaca_3$t$, array[$t$exemplo$t$, $t$chefe$t$, $t$bando-de-oro$t$]::text[], $t$Controla apostas e contrabando no porto velho. Nunca está sozinho.$t$, false) on conflict (id) do nothing;

insert into public.organizacoes (id, nome, resumo, objetivos, segredos, membros, publico) values ('c0000000-0000-4000-8000-000000000001', $t$Bando de Oro$t$, $t$Grupo que controla as apostas e o contrabando do porto velho.$t$, $t$Entrar no leilão subterrâneo da cidade antes do fim do ano.$t$, $t$Oro deve dinheiro a uma família maior e usa o bando para pagar a dívida.$t$, $j$[{"ficha_id":"f0000000-0000-4000-8000-000000000006","funcao":"Chefe"},{"ficha_id":"f0000000-0000-4000-8000-000000000002","funcao":"Guarda pessoal"},{"ficha_id":"f0000000-0000-4000-8000-000000000001","funcao":"Músculo"},{"ficha_id":"f0000000-0000-4000-8000-000000000005","funcao":"Olhos e ouvidos"}]$j$::jsonb, false) on conflict (id) do nothing;

insert into public.sessoes (id, numero, titulo, data, status, preparacao, registro) values ('d0000000-0000-4000-8000-000000000001', 1, $t$O porto velho (exemplo)$t$, '2026-12-05', $t$jogada$t$, $j${"objetivo":"Apresentar o Bando de Oro e o rival do grupo.","cenas":[{"id":"i1","texto":"Chegada ao porto atrás da recompensa","feito":true},{"id":"i2","texto":"Mirela vende a pista","feito":true},{"id":"i3","texto":"Briga com Dario no armazém","feito":true},{"id":"i4","texto":"Kazu aparece no telhado","feito":false}],"npcs":["f0000000-0000-4000-8000-000000000001","f0000000-0000-4000-8000-000000000005","f0000000-0000-4000-8000-000000000004"],"ganchos":"O alvo da recompensa trabalha para Oro.","notas":""}$j$::jsonb, $j${"resumo":"O grupo chegou ao porto velho atrás de uma recompensa e esbarrou em Kazu Renner, que caçava o mesmo alvo. Mirela vendeu a pista para os dois lados. A noite terminou com Dario no chão e o alvo fugindo de barco.","detalhes":"Dario jurou vingança.\nKazu viu alguém do grupo usar Ren e anotou o nome.\nA cena do telhado não aconteceu; fica para depois.","ideias":[{"id":"i5","texto":"Kazu propõe uma aliança temporária"},{"id":"i6","texto":"Gaspard manda chamar o grupo","usada":true},{"id":"i7","texto":"Mirela deve dinheiro a Oro"}]}$j$::jsonb) on conflict (id) do nothing;
insert into public.sessoes (id, numero, titulo, data, status, preparacao, registro) values ('d0000000-0000-4000-8000-000000000002', 2, $t$Convite do chefe (exemplo)$t$, '2026-12-12', $t$planejada$t$, $j${"objetivo":"Encontro com Gaspard Oro; o grupo decide se trabalha para ele.","cenas":[{"id":"i8","texto":"Dario entrega o convite, de cara amarrada"},{"id":"i9","texto":"Jantar com Gaspard, Ilse de pé atrás dele"},{"id":"i10","texto":"A proposta: tirar Kazu do caminho"}],"npcs":["f0000000-0000-4000-8000-000000000006","f0000000-0000-4000-8000-000000000002","f0000000-0000-4000-8000-000000000001"],"ganchos":"Se recusarem, Ilse passa a seguir o grupo.","notas":""}$j$::jsonb, $j${"resumo":"","detalhes":"","ideias":[]}$j$::jsonb) on conflict (id) do nothing;

commit;
