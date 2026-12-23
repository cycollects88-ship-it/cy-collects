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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      carts: {
        Row: {
          amount: number | null
          created_at: string
          id: string
          product_id: string | null
          service_id: string | null
          user_id: string | null
        }
        Insert: {
          amount?: number | null
          created_at?: string
          id?: string
          product_id?: string | null
          service_id?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string
          id?: string
          product_id?: string | null
          service_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "carts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carts_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean | null
          created_at: string
          deleted_at: string | null
          id: string
          name: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          category_id: string | null
          condition: string | null
          created_at: string
          deleted_at: string | null
          id: string
          media_url_back: string | null
          media_url_extra: string | null
          media_url_front: string | null
          name: string | null
          price: number | null
        }
        Insert: {
          category_id?: string | null
          condition?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          media_url_back?: string | null
          media_url_extra?: string | null
          media_url_front?: string | null
          name?: string | null
          price?: number | null
        }
        Update: {
          category_id?: string | null
          condition?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          media_url_back?: string | null
          media_url_extra?: string | null
          media_url_front?: string | null
          name?: string | null
          price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          media_url: string | null
          name: string | null
          price: number | null
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          media_url?: string | null
          name?: string | null
          price?: number | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          media_url?: string | null
          name?: string | null
          price?: number | null
        }
        Relationships: []
      }
      user_details: {
        Row: {
          created_at: string
          id: string
          role: string | null
          user_id: string | null
          phone_number: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          role?: string | null
          user_id?: string | null
          phone_number?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          role?: string | null
          user_id?: string | null
          phone_number?: string | null
        }
        Relationships: []
      }
      want_to_buy: {
        Row: {
          card_name: string | null
          condition: string | null
          created_at: string
          done: boolean | null
          id: string
          media_url: string | null
          user_id: string | null
        }
        Insert: {
          card_name?: string | null
          condition?: string | null
          created_at?: string
          done?: boolean | null
          id?: string
          media_url?: string | null
          user_id?: string | null
        }
        Update: {
          card_name?: string | null
          condition?: string | null
          created_at?: string
          done?: boolean | null
          id?: string
          media_url?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      stores: {
        Row: {
          id: string
          name: string
          store_code: string
          location: string | null
          country: string | null
          active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          store_code: string
          location?: string | null
          country?: string | null
          active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          store_code?: string
          location?: string | null
          country?: string | null
          active?: boolean
          created_at?: string
        }
        Relationships: []
      }
      monthly_batches: {
        Row: {
          id: string
          monthly_batch_code: string
          store_id: string
          year_month: string
          scanner_token: string
          scanner_mode: string
          closed_at: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          monthly_batch_code: string
          store_id: string
          year_month: string
          scanner_token: string
          scanner_mode?: string
          closed_at?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          monthly_batch_code?: string
          store_id?: string
          year_month?: string
          scanner_token?: string
          scanner_mode?: string
          closed_at?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_batches_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_customers: {
        Row: {
          id: string
          name: string
          phone: string
          email: string | null
          auth_user_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          phone: string
          email?: string | null
          auth_user_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          phone?: string
          email?: string | null
          auth_user_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      seller_settings: {
        Row: {
          id: string
          overdue_threshold_days: number
          collect_confirm_mode: Database["public"]["Enums"]["ops_collect_confirm_mode"]
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          overdue_threshold_days?: number
          collect_confirm_mode?: Database["public"]["Enums"]["ops_collect_confirm_mode"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          overdue_threshold_days?: number
          collect_confirm_mode?: Database["public"]["Enums"]["ops_collect_confirm_mode"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ops_orders: {
        Row: {
          id: string
          code: string
          customer_id: string | null
          customer_name: string
          customer_phone: string
          store_id: string
          monthly_batch_id: string
          status: Database["public"]["Enums"]["ops_order_status"]
          tracking_key: string
          packing_photo_ref: string | null
          notes: string | null
          source: Database["public"]["Enums"]["ops_order_source"]
          created_by: string | null
          created_at: string
          updated_at: string
          ready_at_drop: string | null
          store_confirm_at: string | null
          customer_confirm_at: string | null
        }
        Insert: {
          id?: string
          code: string
          customer_id?: string | null
          customer_name: string
          customer_phone: string
          store_id: string
          monthly_batch_id: string
          status?: Database["public"]["Enums"]["ops_order_status"]
          tracking_key: string
          packing_photo_ref?: string | null
          notes?: string | null
          source?: Database["public"]["Enums"]["ops_order_source"]
          created_by?: string | null
          created_at?: string
          updated_at?: string
          ready_at_drop?: string | null
          store_confirm_at?: string | null
          customer_confirm_at?: string | null
        }
        Update: {
          id?: string
          code?: string
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string
          store_id?: string
          monthly_batch_id?: string
          status?: Database["public"]["Enums"]["ops_order_status"]
          tracking_key?: string
          packing_photo_ref?: string | null
          notes?: string | null
          source?: Database["public"]["Enums"]["ops_order_source"]
          created_by?: string | null
          created_at?: string
          updated_at?: string
          ready_at_drop?: string | null
          store_confirm_at?: string | null
          customer_confirm_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ops_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "ops_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_orders_monthly_batch_id_fkey"
            columns: ["monthly_batch_id"]
            isOneToOne: false
            referencedRelation: "monthly_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      status_events: {
        Row: {
          id: string
          order_id: string
          from_status: Database["public"]["Enums"]["ops_order_status"] | null
          to_status: Database["public"]["Enums"]["ops_order_status"]
          actor_type: Database["public"]["Enums"]["ops_status_actor_type"]
          actor_ref: string | null
          note: string | null
          at: string
        }
        Insert: {
          id?: string
          order_id: string
          from_status?: Database["public"]["Enums"]["ops_order_status"] | null
          to_status: Database["public"]["Enums"]["ops_order_status"]
          actor_type: Database["public"]["Enums"]["ops_status_actor_type"]
          actor_ref?: string | null
          note?: string | null
          at?: string
        }
        Update: {
          id?: string
          order_id?: string
          from_status?: Database["public"]["Enums"]["ops_order_status"] | null
          to_status?: Database["public"]["Enums"]["ops_order_status"]
          actor_type?: Database["public"]["Enums"]["ops_status_actor_type"]
          actor_ref?: string | null
          note?: string | null
          at?: string
        }
        Relationships: [
          {
            foreignKeyName: "status_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "ops_orders"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_ops_seller: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_order_by_tracking_code: {
        Args: { p_code: string }
        Returns: Json
      }
      record_customer_packing_photo_confirm: {
        Args: { p_code: string }
        Returns: Json
      }
      get_batch_by_scanner_token: {
        Args: { p_token: string }
        Returns: Json
      }
      get_batch_order_for_scan: {
        Args: { p_token: string; p_code: string }
        Returns: Json
      }
      confirm_batch_order_collected: {
        Args: { p_token: string; p_code: string }
        Returns: Json
      }
      attach_guest_customer_by_phone: {
        Args: { p_phone: string }
        Returns: Json
      }
      list_linked_customer_orders: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
    }
    Enums: {
      ops_order_status:
        | "confirmed"
        | "packing"
        | "packed"
        | "ready"
        | "collected"
      ops_status_actor_type: "seller" | "batch" | "system" | "customer"
      ops_collect_confirm_mode: "store_only" | "both_required"
      ops_order_source: "manual"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      ops_order_status: [
        "confirmed",
        "packing",
        "packed",
        "ready",
        "collected",
      ],
      ops_status_actor_type: ["seller", "batch", "system", "customer"],
      ops_collect_confirm_mode: ["store_only", "both_required"],
      ops_order_source: ["manual"],
    },
  },
} as const
