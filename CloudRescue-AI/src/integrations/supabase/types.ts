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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      approval_tokens: {
        Row: {
          created_at: string
          decision: string
          expires_at: string
          incident_id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision: string
          expires_at?: string
          incident_id: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          decision?: string
          expires_at?: string
          incident_id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_tokens_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor: string
          created_at: string
          id: string
          incident_id: string | null
          payload: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          created_at?: string
          id?: string
          incident_id?: string | null
          payload?: Json | null
        }
        Update: {
          action?: string
          actor?: string
          created_at?: string
          id?: string
          incident_id?: string | null
          payload?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      aws_snapshots: {
        Row: {
          created_at: string
          id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          snapshot: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: []
      }
      cloud_evidence: {
        Row: {
          created_at: string
          evidence: NonNullable<Json>
          id: string
          incident_id: string
          provider: string
          service: string
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence: NonNullable<Json>
          id?: string
          incident_id: string
          provider?: string
          service: string
          summary?: string | null
        }
        Update: {
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          incident_id?: string
          provider?: string
          service?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cloud_evidence_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      incidents: {
        Row: {
          affected_services: NonNullable<Json>
          confidence: number | null
          created_at: string
          environment: string
          id: string
          provider: string
          resolved_at: string | null
          risk_level: string | null
          risk_score: number | null
          root_cause: string | null
          rpo: string | null
          rto: string | null
          severity: string
          source: string
          status: string
          strategy: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          affected_services?: NonNullable<Json>
          confidence?: number | null
          created_at?: string
          environment?: string
          id?: string
          provider?: string
          resolved_at?: string | null
          risk_level?: string | null
          risk_score?: number | null
          root_cause?: string | null
          rpo?: string | null
          rto?: string | null
          severity?: string
          source?: string
          status?: string
          strategy?: string | null
          title: string
        }
        Update: {
          affected_services?: NonNullable<Json>
          confidence?: number | null
          created_at?: string
          environment?: string
          id?: string
          provider?: string
          resolved_at?: string | null
          risk_level?: string | null
          risk_score?: number | null
          root_cause?: string | null
          rpo?: string | null
          rto?: string | null
          severity?: string
          source?: string
          status?: string
          strategy?: string | null
          title?: string
        }
        Relationships: []
      }
      investigation_steps: {
        Row: {
          agent: string
          completed_at: string | null
          findings: NonNullable<Json>
          id: string
          incident_id: string
          label: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          agent: string
          completed_at?: string | null
          findings?: NonNullable<Json>
          id?: string
          incident_id: string
          label: string
          started_at?: string
          status?: string
        }
        Update: {
          agent?: string
          completed_at?: string | null
          findings?: NonNullable<Json>
          id?: string
          incident_id?: string
          label?: string
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "investigation_steps_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      recovery_actions: {
        Row: {
          approval_status: string
          command: string
          executed_at: string | null
          execution_output: string | null
          id: string
          incident_id: string
          ord: number
          risk: string
          title: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          command: string
          executed_at?: string | null
          execution_output?: string | null
          id?: string
          incident_id: string
          ord?: number
          risk?: string
          title: string
        }
        Update: {
          approval_status?: string
          command?: string
          executed_at?: string | null
          execution_output?: string | null
          id?: string
          incident_id?: string
          ord?: number
          risk?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "recovery_actions_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "operator" | "viewer"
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
  public: {
    Enums: {
      app_role: ["admin", "operator", "viewer"],
    },
  },
} as const
