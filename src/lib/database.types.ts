export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      contatos_cliques: {
        Row: {
          aba: string
          criado_em: string
          id: number
          origem_destino: string
          user_id: string
        }
        Insert: {
          aba: string
          criado_em?: string
          id?: never
          origem_destino: string
          user_id?: string
        }
        Update: {
          aba?: string
          criado_em?: string
          id?: never
          origem_destino?: string
          user_id?: string
        }
        Relationships: []
      }
      planilha_registros: {
        Row: {
          campos_revisao: string[]
          carimbo: string | null
          chave_origem: string
          chegada_codigo: Database["public"]["Enums"]["codigo_local"] | null
          chegada_em: string | null
          chegada_local: string | null
          chegada_meio: Database["public"]["Enums"]["meio_transporte"] | null
          chegada_voo: string | null
          consentimento: boolean
          created_at: string
          id: number
          nome: string | null
          observacoes: string | null
          partida_codigo: Database["public"]["Enums"]["codigo_local"] | null
          partida_em: string | null
          partida_local: string | null
          partida_meio: Database["public"]["Enums"]["meio_transporte"] | null
          partida_voo: string | null
          precisa_revisao: boolean
          raw: Json | null
          sincronizado_em: string
          telefone: string | null
          telefone_original: string | null
          user_id: string | null
          vinculado_em: string | null
        }
        Insert: {
          campos_revisao?: string[]
          carimbo?: string | null
          chave_origem: string
          chegada_codigo?: Database["public"]["Enums"]["codigo_local"] | null
          chegada_em?: string | null
          chegada_local?: string | null
          chegada_meio?: Database["public"]["Enums"]["meio_transporte"] | null
          chegada_voo?: string | null
          consentimento?: boolean
          created_at?: string
          id?: never
          nome?: string | null
          observacoes?: string | null
          partida_codigo?: Database["public"]["Enums"]["codigo_local"] | null
          partida_em?: string | null
          partida_local?: string | null
          partida_meio?: Database["public"]["Enums"]["meio_transporte"] | null
          partida_voo?: string | null
          precisa_revisao?: boolean
          raw?: Json | null
          sincronizado_em?: string
          telefone?: string | null
          telefone_original?: string | null
          user_id?: string | null
          vinculado_em?: string | null
        }
        Update: {
          campos_revisao?: string[]
          carimbo?: string | null
          chave_origem?: string
          chegada_codigo?: Database["public"]["Enums"]["codigo_local"] | null
          chegada_em?: string | null
          chegada_local?: string | null
          chegada_meio?: Database["public"]["Enums"]["meio_transporte"] | null
          chegada_voo?: string | null
          consentimento?: boolean
          created_at?: string
          id?: never
          nome?: string | null
          observacoes?: string | null
          partida_codigo?: Database["public"]["Enums"]["codigo_local"] | null
          partida_em?: string | null
          partida_local?: string | null
          partida_meio?: Database["public"]["Enums"]["meio_transporte"] | null
          partida_voo?: string | null
          precisa_revisao?: boolean
          raw?: Json | null
          sincronizado_em?: string
          telefone?: string | null
          telefone_original?: string | null
          user_id?: string | null
          vinculado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "planilha_registros_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          nome: string
          telefone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id: string
          nome: string
          telefone: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          telefone?: string
          updated_at?: string
        }
        Relationships: []
      }
      sync_execucoes: {
        Row: {
          atualizados: number | null
          erro: string | null
          finalizado_em: string | null
          id: number
          ignorados: number | null
          iniciado_em: string
          inseridos: number | null
          linhas_csv: number | null
          motivo_remocao_pulada: string | null
          registros: number | null
          remocao_pulada: boolean
          removidos: number | null
          resumo: Json | null
        }
        Insert: {
          atualizados?: number | null
          erro?: string | null
          finalizado_em?: string | null
          id?: never
          ignorados?: number | null
          iniciado_em?: string
          inseridos?: number | null
          linhas_csv?: number | null
          motivo_remocao_pulada?: string | null
          registros?: number | null
          remocao_pulada?: boolean
          removidos?: number | null
          resumo?: Json | null
        }
        Update: {
          atualizados?: number | null
          erro?: string | null
          finalizado_em?: string | null
          id?: never
          ignorados?: number | null
          iniciado_em?: string
          inseridos?: number | null
          linhas_csv?: number | null
          motivo_remocao_pulada?: string | null
          registros?: number | null
          remocao_pulada?: boolean
          removidos?: number | null
          resumo?: Json | null
        }
        Relationships: []
      }
      viagens: {
        Row: {
          chegada_codigo: Database["public"]["Enums"]["codigo_local"] | null
          chegada_em: string | null
          chegada_local: string | null
          chegada_meio: Database["public"]["Enums"]["meio_transporte"] | null
          chegada_voo: string | null
          confirmado_em: string | null
          created_at: string
          observacoes: string | null
          partida_codigo: Database["public"]["Enums"]["codigo_local"] | null
          partida_em: string | null
          partida_local: string | null
          partida_meio: Database["public"]["Enums"]["meio_transporte"] | null
          partida_voo: string | null
          pessoas_no_grupo: number
          status_ida: Database["public"]["Enums"]["status_carona"]
          status_volta: Database["public"]["Enums"]["status_carona"]
          updated_at: string
          user_id: string
        }
        Insert: {
          chegada_codigo?: Database["public"]["Enums"]["codigo_local"] | null
          chegada_em?: string | null
          chegada_local?: string | null
          chegada_meio?: Database["public"]["Enums"]["meio_transporte"] | null
          chegada_voo?: string | null
          confirmado_em?: string | null
          created_at?: string
          observacoes?: string | null
          partida_codigo?: Database["public"]["Enums"]["codigo_local"] | null
          partida_em?: string | null
          partida_local?: string | null
          partida_meio?: Database["public"]["Enums"]["meio_transporte"] | null
          partida_voo?: string | null
          pessoas_no_grupo?: number
          status_ida?: Database["public"]["Enums"]["status_carona"]
          status_volta?: Database["public"]["Enums"]["status_carona"]
          updated_at?: string
          user_id: string
        }
        Update: {
          chegada_codigo?: Database["public"]["Enums"]["codigo_local"] | null
          chegada_em?: string | null
          chegada_local?: string | null
          chegada_meio?: Database["public"]["Enums"]["meio_transporte"] | null
          chegada_voo?: string | null
          confirmado_em?: string | null
          created_at?: string
          observacoes?: string | null
          partida_codigo?: Database["public"]["Enums"]["codigo_local"] | null
          partida_em?: string | null
          partida_local?: string | null
          partida_meio?: Database["public"]["Enums"]["meio_transporte"] | null
          partida_voo?: string | null
          pessoas_no_grupo?: number
          status_ida?: Database["public"]["Enums"]["status_carona"]
          status_volta?: Database["public"]["Enums"]["status_carona"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "viagens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      participantes_lista: {
        Row: {
          chegada_codigo: Database["public"]["Enums"]["codigo_local"] | null
          chegada_em: string | null
          chegada_local: string | null
          chegada_meio: Database["public"]["Enums"]["meio_transporte"] | null
          chegada_voo: string | null
          confirmado_em: string | null
          nome: string | null
          observacoes: string | null
          origem: string | null
          partida_codigo: Database["public"]["Enums"]["codigo_local"] | null
          partida_em: string | null
          partida_local: string | null
          partida_meio: Database["public"]["Enums"]["meio_transporte"] | null
          partida_voo: string | null
          pessoas_no_grupo: number | null
          precisa_revisao: boolean | null
          registro_id: number | null
          status_ida: Database["public"]["Enums"]["status_carona"] | null
          status_volta: Database["public"]["Enums"]["status_carona"] | null
          telefone: string | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      contar_participantes: { Args: never; Returns: number }
      contatos_cliques_por_dia: {
        Args: never
        Returns: {
          dia: string
          total: number
        }[]
      }
      participantes_proximos: {
        Args: { janela_horas?: number }
        Returns: {
          codigo: Database["public"]["Enums"]["codigo_local"]
          confirmado_em: string
          data_hora: string
          diferenca_minutos: number
          local: string
          meio: Database["public"]["Enums"]["meio_transporte"]
          nome: string
          observacoes: string
          origem: string
          pessoas_no_grupo: number
          precisa_revisao: boolean
          registro_id: number
          status: Database["public"]["Enums"]["status_carona"]
          telefone: string
          tipo: string
          user_id: string
          voo: string
        }[]
      }
      reivindicar_registro_por_nome: {
        Args: { registro_id: number }
        Returns: string
      }
      remover_ausentes_planilha: { Args: { chaves: string[] }; Returns: number }
      sincronizar_planilha: { Args: { registros: Json }; Returns: Json }
      vincular_registro_planilha: {
        Args: { registro_id: number }
        Returns: {
          campos_revisao: string[]
          carimbo: string | null
          chave_origem: string
          chegada_codigo: Database["public"]["Enums"]["codigo_local"] | null
          chegada_em: string | null
          chegada_local: string | null
          chegada_meio: Database["public"]["Enums"]["meio_transporte"] | null
          chegada_voo: string | null
          consentimento: boolean
          created_at: string
          id: number
          nome: string | null
          observacoes: string | null
          partida_codigo: Database["public"]["Enums"]["codigo_local"] | null
          partida_em: string | null
          partida_local: string | null
          partida_meio: Database["public"]["Enums"]["meio_transporte"] | null
          partida_voo: string | null
          precisa_revisao: boolean
          raw: Json | null
          sincronizado_em: string
          telefone: string | null
          telefone_original: string | null
          user_id: string | null
          vinculado_em: string | null
        }
        SetofOptions: {
          from: "*"
          to: "planilha_registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      codigo_local: "GRU" | "CGH" | "VCP" | "TIETE" | "MARIAPOLIS" | "OUTRO"
      meio_transporte: "aviao" | "onibus" | "carro" | "outro"
      status_carona:
        | "procurando"
        | "combinado"
        | "tenho_vagas"
        | "por_conta_propria"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      codigo_local: ["GRU", "CGH", "VCP", "TIETE", "MARIAPOLIS", "OUTRO"],
      meio_transporte: ["aviao", "onibus", "carro", "outro"],
      status_carona: [
        "procurando",
        "combinado",
        "tenho_vagas",
        "por_conta_propria",
      ],
    },
  },
} as const
