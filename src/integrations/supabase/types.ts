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
  public: {
    Tables: {
      accounts: {
        Row: {
          created_at: string | null
          id: string
          monthly_income: number | null
          name: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          monthly_income?: number | null
          name: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          monthly_income?: number | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      bill_payments: {
        Row: {
          amount_paid: number | null
          bill_id: string
          id: string
          paid_at: string
          paid_month: string
        }
        Insert: {
          amount_paid?: number | null
          bill_id: string
          id?: string
          paid_at?: string
          paid_month: string
        }
        Update: {
          amount_paid?: number | null
          bill_id?: string
          id?: string
          paid_at?: string
          paid_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_payments_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "recurring_bills"
            referencedColumns: ["id"]
          },
        ]
      }
      caixinha_deposits: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          date: string
          id: string
          type: string
        }
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          date?: string
          id?: string
          type?: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          date?: string
          id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "caixinha_deposits_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      cards: {
        Row: {
          account_id: string
          card_limit: number
          closing_day: number | null
          created_at: string
          credit_limit: number | null
          due_day: number
          id: string
          name: string
        }
        Insert: {
          account_id: string
          card_limit?: number
          closing_day?: number | null
          created_at?: string
          credit_limit?: number | null
          due_day?: number
          id?: string
          name: string
        }
        Update: {
          account_id?: string
          card_limit?: number
          closing_day?: number | null
          created_at?: string
          credit_limit?: number | null
          due_day?: number
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "cards_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          account_id: string
          color: string
          created_at: string
          icon: string
          id: string
          name: string
        }
        Insert: {
          account_id: string
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name: string
        }
        Update: {
          account_id?: string
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          account_id: string
          amount: number
          card_id: string | null
          category_id: string
          created_at: string
          created_by: string
          date: string
          description: string
          id: string
          installment_group_id: string | null
          installment_number: number | null
          installment_total: number | null
          payment_method: string
        }
        Insert: {
          account_id: string
          amount: number
          card_id?: string | null
          category_id: string
          created_at?: string
          created_by: string
          date: string
          description: string
          id?: string
          installment_group_id?: string | null
          installment_number?: number | null
          installment_total?: number | null
          payment_method?: string
        }
        Update: {
          account_id?: string
          amount?: number
          card_id?: string | null
          category_id?: string
          created_at?: string
          created_by?: string
          date?: string
          description?: string
          id?: string
          installment_group_id?: string | null
          installment_number?: number | null
          installment_total?: number | null
          payment_method?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_financial_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      income_sources: {
        Row: {
          account_id: string
          active: boolean
          amount: number
          created_at: string
          description: string | null
          id: string
          kind: string
          name: string
          receive_date: string | null
          receive_day: number | null
        }
        Insert: {
          account_id: string
          active?: boolean
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          name: string
          receive_date?: string | null
          receive_day?: number | null
        }
        Update: {
          account_id?: string
          active?: boolean
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          name?: string
          receive_date?: string | null
          receive_day?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "income_sources_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      incomes: {
        Row: {
          account_id: string | null
          amount: number
          created_at: string | null
          date: string | null
          day_of_month: number | null
          description: string
          id: string
          is_recurring: boolean | null
          month: number | null
          notes: string | null
          received_at: string | null
          source_id: string | null
          status: string
          type: string | null
          year: number | null
        }
        Insert: {
          account_id?: string | null
          amount: number
          created_at?: string | null
          date?: string | null
          day_of_month?: number | null
          description: string
          id?: string
          is_recurring?: boolean | null
          month?: number | null
          notes?: string | null
          received_at?: string | null
          source_id?: string | null
          status?: string
          type?: string | null
          year?: number | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          created_at?: string | null
          date?: string | null
          day_of_month?: number | null
          description?: string
          id?: string
          is_recurring?: boolean | null
          month?: number | null
          notes?: string | null
          received_at?: string | null
          source_id?: string | null
          status?: string
          type?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "incomes_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incomes_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "income_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      installments: {
        Row: {
          account_id: string
          amount: number
          card_id: string
          created_at: string | null
          expense_id: string
          id: string
          installment_number: number
          invoice_id: string
          month: number
          total_installments: number
          year: number
        }
        Insert: {
          account_id: string
          amount: number
          card_id: string
          created_at?: string | null
          expense_id: string
          id?: string
          installment_number: number
          invoice_id: string
          month: number
          total_installments: number
          year: number
        }
        Update: {
          account_id?: string
          amount?: number
          card_id?: string
          created_at?: string | null
          expense_id?: string
          id?: string
          installment_number?: number
          invoice_id?: string
          month?: number
          total_installments?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "installments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_financial_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          account_id: string
          amount_paid: number
          card_id: string
          created_at: string | null
          id: string
          month: number
          status: string
          total_amount: number
          year: number
        }
        Insert: {
          account_id: string
          amount_paid?: number
          card_id: string
          created_at?: string | null
          id?: string
          month: number
          status?: string
          total_amount?: number
          year: number
        }
        Update: {
          account_id?: string
          amount_paid?: number
          card_id?: string
          created_at?: string | null
          id?: string
          month?: number
          status?: string
          total_amount?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_financial_status"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_id: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          account_id?: string | null
          created_at?: string
          email?: string | null
          id: string
          name?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      recurring_bills: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          due_day: number
          id: string
          name: string
        }
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          due_day?: number
          id?: string
          name: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          due_day?: number
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_bills_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_accounts: {
        Row: {
          created_at: string
          id: string
          invite_code: string | null
          monthly_balance: number
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          invite_code?: string | null
          monthly_balance?: number
          name?: string
        }
        Update: {
          created_at?: string
          id?: string
          invite_code?: string | null
          monthly_balance?: number
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      cards_financial_status: {
        Row: {
          available_limit: number | null
          closing_day: number | null
          credit_limit: number | null
          due_day: number | null
          id: string | null
          name: string | null
          used_limit: number | null
        }
        Relationships: []
      }
      monthly_income_summary: {
        Row: {
          account_id: string | null
          month: number | null
          total_income: number | null
          year: number | null
        }
        Relationships: [
          {
            foreignKeyName: "incomes_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      create_card_installments: {
        Args: {
          p_account: string
          p_amount: number
          p_card: string
          p_category: string
          p_description: string
          p_installments: number
        }
        Returns: undefined
      }
      create_installments: {
        Args: {
          p_account: string
          p_card: string
          p_expense: string
          p_installments: number
          p_month: number
          p_total: number
          p_year: number
        }
        Returns: undefined
      }
      create_invoice_if_not_exists: {
        Args: {
          p_account: string
          p_card: string
          p_month: number
          p_year: number
        }
        Returns: string
      }
      delete_old_financial_data: { Args: never; Returns: undefined }
      generate_monthly_recurring_bills: { Args: never; Returns: undefined }
      generate_recurring_expenses: { Args: never; Returns: undefined }
      get_card_available_limit: { Args: { p_card: string }; Returns: number }
      get_card_used_limit: { Args: { p_card: string }; Returns: number }
      user_belongs_to_account: {
        Args: { _account_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
