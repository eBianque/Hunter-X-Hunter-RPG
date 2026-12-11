/**
 * Tipos das tabelas, no formato que o supabase-js espera. Espelham as
 * migrações em supabase/migrations. Se mudar uma migração, mude aqui.
 * (Dá para gerar com `npx supabase gen types typescript`, mas a forma escrita
 * à mão documenta melhor o que cada coluna JSONB guarda.)
 *
 * Nenhuma coluna guarda valor derivado. Ver CLAUDE.md.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [chave: string]: Json | undefined }
  | Json[];

/** id da perícia (slug) -> pontos comprados. Nunca o total. */
export type MapaDePontos = Record<string, number>;

export type Papel = "mestre" | "jogador";
export type TipoFicha = "npc" | "fera" | "jogador";
export type Seccao = "mundo" | "sistema" | "campanha";
export type StatusSessao = "planejada" | "jogada";

type Tabela<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type PerfilRow = {
  id: string;
  nome: string;
  papel: Papel;
  criado_em: string;
};

export type RulesetRow = {
  id: string;
  versao: number;
  dados: Json;
  nota: string;
  criado_em: string;
  ativo: boolean;
};

export type FichaRow = {
  id: string;
  tipo: TipoFicha;
  nome: string;
  dono_id: string | null;
  ruleset_id: string | null;
  origem_id: string | null;
  tipo_nen_id: string | null;
  nao_desperto: boolean;
  pericias: MapaDePontos;
  pericias_nen: MapaDePontos;
  habilidades: string[];
  hatsu: Json[];
  extra: { [chave: string]: Json | undefined };
  nivel_ameaca: string | null;
  tags: string[];
  notas: string;
  publico: boolean;
  criado_em: string;
  atualizado_em: string;
};

export type OrganizacaoRow = {
  id: string;
  nome: string;
  resumo: string;
  objetivos: string;
  segredos: string;
  membros: Json[];
  publico: boolean;
  criado_em: string;
  atualizado_em: string;
};

export type PaginaRow = {
  id: string;
  slug: string;
  titulo: string;
  corpo: string;
  seccao: Seccao;
  ordem: number;
  publico: boolean;
  criado_em: string;
  atualizado_em: string;
};

/** Diário e preparação de uma sessão. Texto e listas do mestre; nada calculado. */
export type SessaoRow = {
  id: string;
  numero: number;
  titulo: string;
  /** YYYY-MM-DD */
  data: string | null;
  status: StatusSessao;
  /** { objetivo, cenas: [{id, texto, feito}], npcs: [ficha_id], ganchos, notas } */
  preparacao: { [chave: string]: Json | undefined };
  /** { resumo, detalhes, ideias: [{id, texto, usada}] } */
  registro: { [chave: string]: Json | undefined };
  criado_em: string;
  atualizado_em: string;
};

type Opcional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type Database = {
  public: {
    Tables: {
      profiles: Tabela<
        PerfilRow,
        Opcional<PerfilRow, "nome" | "papel" | "criado_em">,
        Partial<Pick<PerfilRow, "nome" | "papel">>
      >;
      rulesets: Tabela<RulesetRow, Opcional<RulesetRow, "id" | "nota" | "criado_em" | "ativo">>;
      fichas: Tabela<
        FichaRow,
        Opcional<
          FichaRow,
          | "id"
          | "dono_id"
          | "ruleset_id"
          | "origem_id"
          | "tipo_nen_id"
          | "nao_desperto"
          | "pericias"
          | "pericias_nen"
          | "habilidades"
          | "hatsu"
          | "extra"
          | "nivel_ameaca"
          | "tags"
          | "notas"
          | "publico"
          | "criado_em"
          | "atualizado_em"
        >
      >;
      organizacoes: Tabela<
        OrganizacaoRow,
        Opcional<
          OrganizacaoRow,
          | "id"
          | "resumo"
          | "objetivos"
          | "segredos"
          | "membros"
          | "publico"
          | "criado_em"
          | "atualizado_em"
        >
      >;
      paginas: Tabela<
        PaginaRow,
        Opcional<PaginaRow, "id" | "corpo" | "ordem" | "publico" | "criado_em" | "atualizado_em">
      >;
      sessoes: Tabela<
        SessaoRow,
        Opcional<
          SessaoRow,
          "id" | "titulo" | "data" | "status" | "preparacao" | "registro" | "criado_em" | "atualizado_em"
        >
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      is_mestre: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
