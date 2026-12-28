
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "buy_clicks": {
                  Row: {
                    "count": number,"day": string,"ingredient_id": string,"place": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"day": string,"ingredient_id": string,"place": string
                  }
                  Update: {
                    "count"?: number,"day"?: string,"ingredient_id"?: string,"place"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "buy_clicks_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["id"]
    }
                  ]
                },"catalog_meta": {
                  Row: {
                    "id": number,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: number,"version"?: number
                  }
                  Update: {
                    "id"?: number,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "id": string,"name": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"name": string,"sort"?: number
                  }
                  Update: {
                    "id"?: string,"name"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"custom_ingredient_stats": {
                  Row: {
                    "count": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"name": string
                  }
                  Update: {
                    "count"?: number,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"day_themes": {
                  Row: {
                    "category_ids": (string)[],"max_kcal": number | null,"name": string,"theme": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category_ids": (string)[],"max_kcal"?: number | null,"name": string,"theme": string,"weekday": number
                  }
                  Update: {
                    "category_ids"?: (string)[],"max_kcal"?: number | null,"name"?: string,"theme"?: string,"weekday"?: number
                  }
                  Relationships: [
                    
                  ]
                },"dish_ingredients": {
                  Row: {
                    "dish_id": string,"ingredient_id": string,"is_key": boolean,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "dish_id": string,"ingredient_id": string,"is_key"?: boolean,"sort"?: number
                  }
                  Update: {
                    "dish_id"?: string,"ingredient_id"?: string,"is_key"?: boolean,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "dish_ingredients_dish_id_fkey"
      columns: ["dish_id"]
isOneToOne: false
      referencedRelation: "dishes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dish_ingredients_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["id"]
    }
                  ]
                },"dish_links": {
                  Row: {
                    "dish_id": string,"id": string,"provider": string,"sort": number,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "dish_id": string,"id"?: string,"provider": string,"sort"?: number,"url"?: string | null
                  }
                  Update: {
                    "dish_id"?: string,"id"?: string,"provider"?: string,"sort"?: number,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dish_links_dish_id_fkey"
      columns: ["dish_id"]
isOneToOne: false
      referencedRelation: "dishes"
      referencedColumns: ["id"]
    }
                  ]
                },"dishes": {
                  Row: {
                    "amounts": Json | null,"category_id": string,"id": string,"is_active": boolean,"kcal_note": string | null,"kcal_per_serving": number,"kit_url": string | null,"name": string,"slug": string,"steps": Json | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amounts"?: Json | null,"category_id": string,"id"?: string,"is_active"?: boolean,"kcal_note"?: string | null,"kcal_per_serving": number,"kit_url"?: string | null,"name": string,"slug": string,"steps"?: Json | null,"updated_at"?: string
                  }
                  Update: {
                    "amounts"?: Json | null,"category_id"?: string,"id"?: string,"is_active"?: boolean,"kcal_note"?: string | null,"kcal_per_serving"?: number,"kit_url"?: string | null,"name"?: string,"slug"?: string,"steps"?: Json | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dishes_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"favorites": {
                  Row: {
                    "created_at": string,"dish_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dish_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"dish_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorites_dish_id_fkey"
      columns: ["dish_id"]
isOneToOne: false
      referencedRelation: "dishes"
      referencedColumns: ["id"]
    }
                  ]
                },"fridge_items": {
                  Row: {
                    "added_at": string,"custom_name": string | null,"expires_on": string | null,"id": string,"ingredient_id": string | null,"name_snapshot": string,"quantity": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"custom_name"?: string | null,"expires_on"?: string | null,"id"?: string,"ingredient_id"?: string | null,"name_snapshot": string,"quantity"?: string | null,"user_id": string
                  }
                  Update: {
                    "added_at"?: string,"custom_name"?: string | null,"expires_on"?: string | null,"id"?: string,"ingredient_id"?: string | null,"name_snapshot"?: string,"quantity"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fridge_items_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["id"]
    }
                  ]
                },"ingredient_aliases": {
                  Row: {
                    "alias": string,"ingredient_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alias": string,"ingredient_id": string
                  }
                  Update: {
                    "alias"?: string,"ingredient_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ingredient_aliases_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["id"]
    }
                  ]
                },"ingredient_groups": {
                  Row: {
                    "id": string,"name": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"name": string,"sort"?: number
                  }
                  Update: {
                    "id"?: string,"name"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"ingredients": {
                  Row: {
                    "buy_url": string | null,"color": string,"group_id": string,"id": string,"is_active": boolean,"is_staple": boolean,"kcal_per_100g": number | null,"name": string,"nutrition_source": string,"shape": string,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "buy_url"?: string | null,"color": string,"group_id": string,"id"?: string,"is_active"?: boolean,"is_staple"?: boolean,"kcal_per_100g"?: number | null,"name": string,"nutrition_source"?: string,"shape": string,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "buy_url"?: string | null,"color"?: string,"group_id"?: string,"id"?: string,"is_active"?: boolean,"is_staple"?: boolean,"kcal_per_100g"?: number | null,"name"?: string,"nutrition_source"?: string,"shape"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ingredients_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "ingredient_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"kit_clicks": {
                  Row: {
                    "count": number,"day": string,"dish_id": string,"place": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"day": string,"dish_id": string,"place": string
                  }
                  Update: {
                    "count"?: number,"day"?: string,"dish_id"?: string,"place"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kit_clicks_dish_id_fkey"
      columns: ["dish_id"]
isOneToOne: false
      referencedRelation: "dishes"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "age_confirmed_at": string | null,"created_at": string,"id": string,"nickname": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_confirmed_at"?: string | null,"created_at"?: string,"id": string,"nickname"?: string,"role"?: string
                  }
                  Update: {
                    "age_confirmed_at"?: string | null,"created_at"?: string,"id"?: string,"nickname"?: string,"role"?: string
                  }
                  Relationships: [
                    
                  ]
                },"weekly_picks": {
                  Row: {
                    "dish_id": string,"user_id": string,"week_start": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "dish_id": string,"user_id": string,"week_start": string,"weekday": number
                  }
                  Update: {
                    "dish_id"?: string,"user_id"?: string,"week_start"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "weekly_picks_dish_id_fkey"
      columns: ["dish_id"]
isOneToOne: false
      referencedRelation: "dishes"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_shorts": {
                  Row: {
                    "created_at": string,"day": string,"description": string,"dish_name": string,"dish_slug": string | null,"extras": NonNullable<Json>,"hashtags": string,"kind": string,"title": string,"video_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"description": string,"dish_name": string,"dish_slug"?: string | null,"extras"?: NonNullable<Json>,"hashtags": string,"kind"?: string,"title": string,"video_path": string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"description"?: string,"dish_name"?: string,"dish_slug"?: string | null,"extras"?: NonNullable<Json>,"hashtags"?: string,"kind"?: string,"title"?: string,"video_path"?: string
                  }
                  Relationships: [
                    
                  ]
                },"weekly_shorts": {
                  Row: {
                    "created_at": string,"description": string,"dishes": NonNullable<Json>,"hashtags": string,"title": string,"video_path": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description": string,"dishes"?: NonNullable<Json>,"hashtags": string,"title": string,"video_path": string,"week_start": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"dishes"?: NonNullable<Json>,"hashtags"?: string,"title"?: string,"video_path"?: string,"week_start"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_buy_clicks":
{ Args: { "p_days"?: number }; Returns: {
              "clicks": number,"ingredient_id": string,"place": string
            }[]
                           },
"admin_clicks_since":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"admin_kit_clicks":
{ Args: { "p_days"?: number }; Returns: {
              "clicks": number,"dish_id": string,"place": string
            }[]
                           },
"admin_save_dish":
{ Args: { "p_active": boolean,"p_category": string,"p_id"?: string,"p_kcal": number,"p_kcal_note"?: string,"p_key": (string)[],"p_name": string,"p_optional": (string)[],"p_slug": string }; Returns: string
                           },
"admin_usage":
{ Args: Record<PropertyKey, never>; Returns: {
              "db_bytes": number,"monthly_active_users": number
            }[]
                           },
"bump_buy_click":
{ Args: { "p_ingredient_id": string,"p_place": string }; Returns: undefined
                           },
"bump_custom_ingredient":
{ Args: { "name": string }; Returns: undefined
                           },
"bump_kit_click":
{ Args: { "p_dish_id": string,"p_place": string }; Returns: undefined
                           },
"create_poll":
{ Args: { "p_dish_ids": string[],"p_question": string }; Returns: string
                           },
"dish_ratio":
{ Args: { "ingredient_ids": (string)[],"p_dish_id": string }; Returns: {
              "hit_ids": (string)[],"miss_ids": (string)[],"ratio": number
            }[]
                           },
"fnv1a32":
{ Args: { "s": string }; Returns: number
                           },
"get_catalog":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_poll":
{ Args: { "p_id": string,"p_voter": string }; Returns: Json
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"match_dishes":
{ Args: { "category_ids": (string)[],"ingredient_ids": (string)[],"lim"?: number,"off"?: number }; Returns: {
              "dish_id": string,"hit_ids": (string)[],"miss_ids": (string)[],"ratio": number,"total": number
            }[]
                           },
"vote_poll":
{ Args: { "p_dish_id": string,"p_id": string,"p_voter": string }; Returns: Json
                           },
"weekly_plan":
{ Args: { "ingredient_ids": (string)[],"picks"?: Json,"seed": string,"week_start": string }; Returns: {
              "candidate_ids": (string)[],"dish_id": string,"hit_ids": (string)[],"miss_ids": (string)[],"weekday": number
            }[]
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
