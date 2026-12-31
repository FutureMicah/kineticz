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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      discount_codes: {
        Row: {
          active: boolean
          amount_off: number | null
          code: string
          created_at: string
          expires_at: string | null
          max_uses: number | null
          percent_off: number | null
          used_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount_off?: number | null
          code: string
          created_at?: string
          expires_at?: string | null
          max_uses?: number | null
          percent_off?: number | null
          used_count?: number
        }
        Update: {
          active?: boolean
          amount_off?: number | null
          code?: string
          created_at?: string
          expires_at?: string | null
          max_uses?: number | null
          percent_off?: number | null
          used_count?: number
        }
        Relationships: []
      }
      orders: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          currency: string
          customer: NonNullable<Json>
          fulfillment_status: string
          id: string
          items: NonNullable<Json>
          paid_at: string | null
          provider_reference: string | null
          reference: string
          status: string
          tracking_number: string | null
          tracking_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          currency?: string
          customer?: NonNullable<Json>
          fulfillment_status?: string
          id?: string
          items?: NonNullable<Json>
          paid_at?: string | null
          provider_reference?: string | null
          reference: string
          status?: string
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          currency?: string
          customer?: NonNullable<Json>
          fulfillment_status?: string
          id?: string
          items?: NonNullable<Json>
          paid_at?: string | null
          provider_reference?: string | null
          reference?: string
          status?: string
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      product_images: {
        Row: {
          alt: string | null
          created_at: string
          data_url: string
          id: string
          mime: string
          position: number
          product_id: string | null
        }
        ComputedFields: never
        Insert: {
          alt?: string | null
          created_at?: string
          data_url: string
          id?: string
          mime: string
          position?: number
          product_id?: string | null
        }
        Update: {
          alt?: string | null
          created_at?: string
          data_url?: string
          id?: string
          mime?: string
          position?: number
          product_id?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          colors: NonNullable<Json>
          created_at: string
          description: string
          featured: boolean
          gender: string
          id: string
          image_url: string | null
          name: string
          old_price: number | null
          price: number
          rating: number
          reviews: number
          sizes: string[]
          slug: string
          status: string
          stock: number
          store: string
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          colors?: NonNullable<Json>
          created_at?: string
          description?: string
          featured?: boolean
          gender: string
          id: string
          image_url?: string | null
          name: string
          old_price?: number | null
          price: number
          rating?: number
          reviews?: number
          sizes?: string[]
          slug: string
          status?: string
          stock?: number
          store?: string
          tags?: string[]
          updated_at?: string
        }
        Update: {
          category?: string
          colors?: NonNullable<Json>
          created_at?: string
          description?: string
          featured?: boolean
          gender?: string
          id?: string
          image_url?: string | null
          name?: string
          old_price?: number | null
          price?: number
          rating?: number
          reviews?: number
          sizes?: string[]
          slug?: string
          status?: string
          stock?: number
          store?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      shop_admin_users: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          password_hash: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          password_hash: string
          role?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          password_hash?: string
          role?: string
        }
        Relationships: []
      }
      shop_screenshot_receipts: {
        Row: {
          captured_at: string
          created_at: string
          id: string
          image_bytes: number
          image_data_url: string
          image_mime: string
          label: string
          masked: boolean
          masked_values: number
          note: string | null
          order_ref: string | null
          page_path: string | null
          page_title: string | null
          page_url: string | null
          source: string | null
          status: string
          viewport: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          created_at?: string
          id: string
          image_bytes?: number
          image_data_url: string
          image_mime?: string
          label?: string
          masked?: boolean
          masked_values?: number
          note?: string | null
          order_ref?: string | null
          page_path?: string | null
          page_title?: string | null
          page_url?: string | null
          source?: string | null
          status?: string
          viewport?: string | null
        }
        Update: {
          captured_at?: string
          created_at?: string
          id?: string
          image_bytes?: number
          image_data_url?: string
          image_mime?: string
          label?: string
          masked?: boolean
          masked_values?: number
          note?: string | null
          order_ref?: string | null
          page_path?: string | null
          page_title?: string | null
          page_url?: string | null
          source?: string | null
          status?: string
          viewport?: string | null
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          announcement: string | null
          contact_email: string | null
          free_shipping_amount: number | null
          id: number
          store_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          announcement?: string | null
          contact_email?: string | null
          free_shipping_amount?: number | null
          id: number
          store_name?: string
          updated_at?: string
        }
        Update: {
          announcement?: string | null
          contact_email?: string | null
          free_shipping_amount?: number | null
          id?: number
          store_name?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
