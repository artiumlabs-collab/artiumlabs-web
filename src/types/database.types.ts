// GENERADO MANUALMENTE a partir de:
//   supabase/migrations/0001_artiumlabs_v3_1_clean_schema.sql
//   supabase/migrations/0002_rls_hardening.sql        (2026-11-28)
//   supabase/migrations/0003_rls_gaps.sql             (2026-11-28)
//   supabase/migrations/0004_owner_privacy.sql        (2026-11-28)
// Motivo: Supabase CLI no disponible en el entorno de ejecución del agente.
// Regenerar en cuanto exista CLI/Docker (y reemplazar este archivo por la salida):
//   supabase gen types typescript --local > src/types/database.types.ts
//   (o contra el proyecto: supabase gen types typescript --project-id <ref> --schema public)

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      admin_notifications: {
        Row: {
          body: string | null;
          created_at: string;
          id: string;
          is_read: boolean;
          payload: Json;
          title: string;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          payload?: Json;
          title: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          payload?: Json;
          title?: string;
        };
        Relationships: [];
      };
      artist_palettes: {
        Row: {
          accent_hex: string;
          dominant_hex: string;
          profile_id: string;
          secondary_hex: string;
          text_contrast_mode: string;
          updated_at: string;
        };
        Insert: {
          accent_hex?: string;
          dominant_hex?: string;
          profile_id: string;
          secondary_hex?: string;
          text_contrast_mode?: string;
          updated_at?: string;
        };
        Update: {
          accent_hex?: string;
          dominant_hex?: string;
          profile_id?: string;
          secondary_hex?: string;
          text_contrast_mode?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artist_palettes_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      artwork_awards: {
        Row: {
          artwork_id: string;
          award_year: number | null;
          created_at: string;
          external_link: string | null;
          id: string;
          institution_name: string;
          logo_url: string | null;
          title: string;
        };
        Insert: {
          artwork_id: string;
          award_year?: number | null;
          created_at?: string;
          external_link?: string | null;
          id?: string;
          institution_name: string;
          logo_url?: string | null;
          title: string;
        };
        Update: {
          artwork_id?: string;
          award_year?: number | null;
          created_at?: string;
          external_link?: string | null;
          id?: string;
          institution_name?: string;
          logo_url?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artwork_awards_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
        ];
      };
      artworks: {
        Row: {
          artist_id: string;
          audio_statement_url: string | null;
          collection_type: string;
          created_at: string;
          current_owner_id: string;
          current_valuation_gtq: number | null;
          deleted_at: string | null;
          description: string | null;
          dim_depth_cm: number | null;
          dim_height_cm: number | null;
          dim_width_cm: number | null;
          edition_number: number | null;
          edition_total: number | null;
          edition_type: string | null;
          external_payment_url: string | null;
          id: string;
          idar_code: string | null;
          is_featured: boolean;
          is_resale: boolean;
          is_series: boolean;
          last_valuation_update: string | null;
          likes_count: number;
          location_id: string | null;
          market_frozen: boolean;
          materials: string | null;
          media_urls: string[];
          origin_level: string;
          owner_visibility: string;
          physical_location: string | null;
          price_gtq: number;
          process_media_urls: string[];
          process_video_url: string | null;
          series_name: string | null;
          slug: string | null;
          status: string;
          technique: string;
          technique_code: string | null;
          title: string;
          updated_at: string;
          views_count: number;
          weight_kg: number | null;
          year_created: number | null;
        };
        Insert: {
          artist_id: string;
          audio_statement_url?: string | null;
          collection_type?: string;
          created_at?: string;
          current_owner_id: string;
          current_valuation_gtq?: number | null;
          deleted_at?: string | null;
          description?: string | null;
          dim_depth_cm?: number | null;
          dim_height_cm?: number | null;
          dim_width_cm?: number | null;
          edition_number?: number | null;
          edition_total?: number | null;
          edition_type?: string | null;
          external_payment_url?: string | null;
          id?: string;
          idar_code?: string | null;
          is_featured?: boolean;
          is_resale?: boolean;
          is_series?: boolean;
          last_valuation_update?: string | null;
          likes_count?: number;
          location_id?: string | null;
          market_frozen?: boolean;
          materials?: string | null;
          media_urls?: string[];
          origin_level?: string;
          owner_visibility?: string;
          physical_location?: string | null;
          price_gtq?: number;
          process_media_urls?: string[];
          process_video_url?: string | null;
          series_name?: string | null;
          slug?: string | null;
          status?: string;
          technique: string;
          technique_code?: string | null;
          title: string;
          updated_at?: string;
          views_count?: number;
          weight_kg?: number | null;
          year_created?: number | null;
        };
        Update: {
          artist_id?: string;
          audio_statement_url?: string | null;
          collection_type?: string;
          created_at?: string;
          current_owner_id?: string;
          current_valuation_gtq?: number | null;
          deleted_at?: string | null;
          description?: string | null;
          dim_depth_cm?: number | null;
          dim_height_cm?: number | null;
          dim_width_cm?: number | null;
          edition_number?: number | null;
          edition_total?: number | null;
          edition_type?: string | null;
          external_payment_url?: string | null;
          id?: string;
          idar_code?: string | null;
          is_featured?: boolean;
          is_resale?: boolean;
          is_series?: boolean;
          last_valuation_update?: string | null;
          likes_count?: number;
          location_id?: string | null;
          market_frozen?: boolean;
          materials?: string | null;
          media_urls?: string[];
          origin_level?: string;
          owner_visibility?: string;
          physical_location?: string | null;
          price_gtq?: number;
          process_media_urls?: string[];
          process_video_url?: string | null;
          series_name?: string | null;
          slug?: string | null;
          status?: string;
          technique?: string;
          technique_code?: string | null;
          title?: string;
          updated_at?: string;
          views_count?: number;
          weight_kg?: number | null;
          year_created?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "artworks_artist_id_fkey";
            columns: ["artist_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artworks_current_owner_id_fkey";
            columns: ["current_owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artworks_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artworks_technique_code_fkey";
            columns: ["technique_code"];
            isOneToOne: false;
            referencedRelation: "technique_codes";
            referencedColumns: ["code"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          details: Json | null;
          id: string;
          ip_address: string | null;
          target_id: string | null;
          target_table: string | null;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          details?: Json | null;
          id?: string;
          ip_address?: string | null;
          target_id?: string | null;
          target_table?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          details?: Json | null;
          id?: string;
          ip_address?: string | null;
          target_id?: string | null;
          target_table?: string | null;
        };
        Relationships: [];
      };
      cap_groups: {
        Row: {
          coordinator_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          location_id: string | null;
          name: string;
          slug: string;
        };
        Insert: {
          coordinator_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          location_id?: string | null;
          name: string;
          slug: string;
        };
        Update: {
          coordinator_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          location_id?: string | null;
          name?: string;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cap_groups_coordinator_id_fkey";
            columns: ["coordinator_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cap_groups_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      certifications: {
        Row: {
          artwork_id: string;
          coa_pdf_url: string | null;
          id: string;
          idar_code: string | null;
          issued_at: string;
          owner_id: string;
          reference_value_gtq: number;
          service_tier: string;
          updated_at: string;
        };
        Insert: {
          artwork_id: string;
          coa_pdf_url?: string | null;
          id?: string;
          idar_code?: string | null;
          issued_at?: string;
          owner_id: string;
          reference_value_gtq?: number;
          service_tier?: string;
          updated_at?: string;
        };
        Update: {
          artwork_id?: string;
          coa_pdf_url?: string | null;
          id?: string;
          idar_code?: string | null;
          issued_at?: string;
          owner_id?: string;
          reference_value_gtq?: number;
          service_tier?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "certifications_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: true;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "certifications_idar_code_fkey";
            columns: ["idar_code"];
            isOneToOne: true;
            referencedRelation: "idar_codes";
            referencedColumns: ["code"];
          },
          {
            foreignKeyName: "certifications_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      commissions: {
        Row: {
          artist_id: string | null;
          budget_gtq: number | null;
          buyer_id: string | null;
          created_at: string;
          description: string;
          id: string;
          lead_id: string | null;
          service_type: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          artist_id?: string | null;
          budget_gtq?: number | null;
          buyer_id?: string | null;
          created_at?: string;
          description: string;
          id?: string;
          lead_id?: string | null;
          service_type?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          artist_id?: string | null;
          budget_gtq?: number | null;
          buyer_id?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          lead_id?: string | null;
          service_type?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commissions_artist_id_fkey";
            columns: ["artist_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commissions_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: false;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
        ];
      };
      course_enrollments: {
        Row: {
          completed_at: string | null;
          course_id: string;
          enrolled_at: string;
          order_id: string | null;
          progress_pct: number;
          user_id: string;
        };
        Insert: {
          completed_at?: string | null;
          course_id: string;
          enrolled_at?: string;
          order_id?: string | null;
          progress_pct?: number;
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          course_id?: string;
          enrolled_at?: string;
          order_id?: string | null;
          progress_pct?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_enrollments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_enrollments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          audience: string;
          cap_group_id: string | null;
          cover_image_url: string | null;
          created_at: string;
          credits_price: number | null;
          description: string | null;
          id: string;
          instructor_id: string | null;
          is_published: boolean;
          max_students: number | null;
          modality: string;
          preview_video_url: string | null;
          price_gtq: number;
          requires_renas: boolean;
          slug: string | null;
          starts_at: string | null;
          title: string;
          updated_at: string;
          video_provider: string | null;
        };
        Insert: {
          audience?: string;
          cap_group_id?: string | null;
          cover_image_url?: string | null;
          created_at?: string;
          credits_price?: number | null;
          description?: string | null;
          id?: string;
          instructor_id?: string | null;
          is_published?: boolean;
          max_students?: number | null;
          modality?: string;
          preview_video_url?: string | null;
          price_gtq?: number;
          requires_renas?: boolean;
          slug?: string | null;
          starts_at?: string | null;
          title: string;
          updated_at?: string;
          video_provider?: string | null;
        };
        Update: {
          audience?: string;
          cap_group_id?: string | null;
          cover_image_url?: string | null;
          created_at?: string;
          credits_price?: number | null;
          description?: string | null;
          id?: string;
          instructor_id?: string | null;
          is_published?: boolean;
          max_students?: number | null;
          modality?: string;
          preview_video_url?: string | null;
          price_gtq?: number;
          requires_renas?: boolean;
          slug?: string | null;
          starts_at?: string | null;
          title?: string;
          updated_at?: string;
          video_provider?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "courses_cap_group_id_fkey";
            columns: ["cap_group_id"];
            isOneToOne: false;
            referencedRelation: "cap_groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "courses_instructor_id_fkey";
            columns: ["instructor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      crafts: {
        Row: {
          artisan_id: string;
          category: string;
          commerce_mode: string;
          created_at: string;
          description: string | null;
          external_payment_url: string | null;
          id: string;
          idar_code: string | null;
          is_featured: boolean;
          location_id: string;
          materials: string;
          materials_origin: string | null;
          media_urls: string[];
          origin_level: string;
          price_gtq: number;
          process_media_urls: string[];
          slug: string | null;
          status: string;
          stock_quantity: number;
          technique: string;
          title: string;
          updated_at: string;
          views_count: number;
          weight_kg: number | null;
        };
        Insert: {
          artisan_id: string;
          category: string;
          commerce_mode?: string;
          created_at?: string;
          description?: string | null;
          external_payment_url?: string | null;
          id?: string;
          idar_code?: string | null;
          is_featured?: boolean;
          location_id: string;
          materials: string;
          materials_origin?: string | null;
          media_urls?: string[];
          origin_level?: string;
          price_gtq?: number;
          process_media_urls?: string[];
          slug?: string | null;
          status?: string;
          stock_quantity?: number;
          technique: string;
          title: string;
          updated_at?: string;
          views_count?: number;
          weight_kg?: number | null;
        };
        Update: {
          artisan_id?: string;
          category?: string;
          commerce_mode?: string;
          created_at?: string;
          description?: string | null;
          external_payment_url?: string | null;
          id?: string;
          idar_code?: string | null;
          is_featured?: boolean;
          location_id?: string;
          materials?: string;
          materials_origin?: string | null;
          media_urls?: string[];
          origin_level?: string;
          price_gtq?: number;
          process_media_urls?: string[];
          slug?: string | null;
          status?: string;
          stock_quantity?: number;
          technique?: string;
          title?: string;
          updated_at?: string;
          views_count?: number;
          weight_kg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "crafts_artisan_id_fkey";
            columns: ["artisan_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crafts_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      credit_ledger: {
        Row: {
          balance_after: number;
          created_at: string;
          delta: number;
          external_event_id: string | null;
          id: string;
          metadata: Json;
          reason: string;
          reference_id: string | null;
          user_id: string;
        };
        Insert: {
          balance_after: number;
          created_at?: string;
          delta: number;
          external_event_id?: string | null;
          id?: string;
          metadata?: Json;
          reason: string;
          reference_id?: string | null;
          user_id: string;
        };
        Update: {
          balance_after?: number;
          created_at?: string;
          delta?: number;
          external_event_id?: string | null;
          id?: string;
          metadata?: Json;
          reason?: string;
          reference_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "credit_ledger_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cultural_archive_ia: {
        Row: {
          author_name: string | null;
          created_at: string;
          description: string | null;
          file_url: string;
          ia_identifier: string;
          id: string;
          is_verified: boolean;
          language: string;
          media_type: string;
          thumbnail_url: string | null;
          title: string;
          uploaded_by: string | null;
        };
        Insert: {
          author_name?: string | null;
          created_at?: string;
          description?: string | null;
          file_url: string;
          ia_identifier: string;
          id?: string;
          is_verified?: boolean;
          language?: string;
          media_type?: string;
          thumbnail_url?: string | null;
          title: string;
          uploaded_by?: string | null;
        };
        Update: {
          author_name?: string | null;
          created_at?: string;
          description?: string | null;
          file_url?: string;
          ia_identifier?: string;
          id?: string;
          is_verified?: boolean;
          language?: string;
          media_type?: string;
          thumbnail_url?: string | null;
          title?: string;
          uploaded_by?: string | null;
        };
        Relationships: [];
      };
      custody_chain: {
        Row: {
          artwork_id: string;
          from_owner_id: string | null;
          id: string;
          owner_visibility: string;
          recorded_at: string;
          reference_value_gtq: number;
          to_owner_id: string;
          transfer_id: string | null;
          transfer_type: string;
        };
        Insert: {
          artwork_id: string;
          from_owner_id?: string | null;
          id?: string;
          owner_visibility?: string;
          recorded_at?: string;
          reference_value_gtq?: number;
          to_owner_id: string;
          transfer_id?: string | null;
          transfer_type: string;
        };
        Update: {
          artwork_id?: string;
          from_owner_id?: string | null;
          id?: string;
          owner_visibility?: string;
          recorded_at?: string;
          reference_value_gtq?: number;
          to_owner_id?: string;
          transfer_id?: string | null;
          transfer_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "custody_chain_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "custody_chain_from_owner_id_fkey";
            columns: ["from_owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "custody_chain_to_owner_id_fkey";
            columns: ["to_owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      deal_messages: {
        Row: {
          attachment_url: string | null;
          body: string | null;
          created_at: string;
          deal_room_id: string;
          id: string;
          message_type: string;
          sender_id: string;
        };
        Insert: {
          attachment_url?: string | null;
          body?: string | null;
          created_at?: string;
          deal_room_id: string;
          id?: string;
          message_type?: string;
          sender_id: string;
        };
        Update: {
          attachment_url?: string | null;
          body?: string | null;
          created_at?: string;
          deal_room_id?: string;
          id?: string;
          message_type?: string;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "deal_messages_deal_room_id_fkey";
            columns: ["deal_room_id"];
            isOneToOne: false;
            referencedRelation: "deal_rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deal_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      deal_rooms: {
        Row: {
          artwork_id: string;
          buyer_id: string;
          created_at: string;
          frozen_price_gtq: number;
          id: string;
          seller_id: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          artwork_id: string;
          buyer_id: string;
          created_at?: string;
          frozen_price_gtq: number;
          id?: string;
          seller_id: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          artwork_id?: string;
          buyer_id?: string;
          created_at?: string;
          frozen_price_gtq?: number;
          id?: string;
          seller_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "deal_rooms_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deal_rooms_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deal_rooms_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      diplomas: {
        Row: {
          course_id: string;
          id: string;
          issued_at: string;
          open_badge_json: Json | null;
          pdf_url: string | null;
          user_id: string;
          verification_code: string;
        };
        Insert: {
          course_id: string;
          id?: string;
          issued_at?: string;
          open_badge_json?: Json | null;
          pdf_url?: string | null;
          user_id: string;
          verification_code: string;
        };
        Update: {
          course_id?: string;
          id?: string;
          issued_at?: string;
          open_badge_json?: Json | null;
          pdf_url?: string | null;
          user_id?: string;
          verification_code?: string;
        };
        Relationships: [
          {
            foreignKeyName: "diplomas_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "diplomas_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      email_queue: {
        Row: {
          attempts: number;
          body: string | null;
          created_at: string;
          id: string;
          last_error: string | null;
          scheduled_at: string;
          status: string;
          subject: string;
          to_email: string;
          updated_at: string;
        };
        Insert: {
          attempts?: number;
          body?: string | null;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          scheduled_at?: string;
          status?: string;
          subject: string;
          to_email: string;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          body?: string | null;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          scheduled_at?: string;
          status?: string;
          subject?: string;
          to_email?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      enterprise_tenants: {
        Row: {
          company_name: string;
          created_at: string;
          id: string;
          is_active: boolean;
          modules_enabled: Json;
          monthly_fee_gtq: number;
          owner_id: string | null;
          plan_tier: string;
          slug: string;
          theme_config: Json;
          updated_at: string;
        };
        Insert: {
          company_name: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          modules_enabled?: Json;
          monthly_fee_gtq?: number;
          owner_id?: string | null;
          plan_tier?: string;
          slug: string;
          theme_config?: Json;
          updated_at?: string;
        };
        Update: {
          company_name?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          modules_enabled?: Json;
          monthly_fee_gtq?: number;
          owner_id?: string | null;
          plan_tier?: string;
          slug?: string;
          theme_config?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      featured_slots: {
        Row: {
          created_at: string;
          custom_cta_href: string | null;
          custom_cta_label: string | null;
          custom_image_url: string | null;
          custom_subtitle: string | null;
          custom_title: string | null;
          custom_video_url: string | null;
          ends_at: string | null;
          id: string;
          is_active: boolean;
          priority: number;
          section: string;
          source_id: string | null;
          source_type: string;
          starts_at: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          custom_cta_href?: string | null;
          custom_cta_label?: string | null;
          custom_image_url?: string | null;
          custom_subtitle?: string | null;
          custom_title?: string | null;
          custom_video_url?: string | null;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          priority?: number;
          section: string;
          source_id?: string | null;
          source_type: string;
          starts_at?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          custom_cta_href?: string | null;
          custom_cta_label?: string | null;
          custom_image_url?: string | null;
          custom_subtitle?: string | null;
          custom_title?: string | null;
          custom_video_url?: string | null;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          priority?: number;
          section?: string;
          source_id?: string | null;
          source_type?: string;
          starts_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      idar_codes: {
        Row: {
          activated_at: string | null;
          activation_pin_hash: string | null;
          artwork_id: string | null;
          assigned_artist_id: string | null;
          batch_code: string | null;
          code: string;
          craft_id: string | null;
          created_at: string;
          hardware_type: string;
          lifecycle_status: string;
        };
        Insert: {
          activated_at?: string | null;
          activation_pin_hash?: string | null;
          artwork_id?: string | null;
          assigned_artist_id?: string | null;
          batch_code?: string | null;
          code: string;
          craft_id?: string | null;
          created_at?: string;
          hardware_type?: string;
          lifecycle_status?: string;
        };
        Update: {
          activated_at?: string | null;
          activation_pin_hash?: string | null;
          artwork_id?: string | null;
          assigned_artist_id?: string | null;
          batch_code?: string | null;
          code?: string;
          craft_id?: string | null;
          created_at?: string;
          hardware_type?: string;
          lifecycle_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "idar_codes_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: true;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "idar_codes_assigned_artist_id_fkey";
            columns: ["assigned_artist_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "idar_codes_craft_id_fkey";
            columns: ["craft_id"];
            isOneToOne: true;
            referencedRelation: "crafts";
            referencedColumns: ["id"];
          },
        ];
      };
      kyc_verifications: {
        Row: {
          contract_hash: string | null;
          cui_number: string;
          dpi_back_url: string | null;
          dpi_front_url: string | null;
          legal_name: string;
          nit: string | null;
          ocr_confidence: number | null;
          renas_certificate_url: string | null;
          renas_expires_at: string | null;
          reviewer_notes: string | null;
          signature_url: string | null;
          status: string;
          submitted_at: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          contract_hash?: string | null;
          cui_number: string;
          dpi_back_url?: string | null;
          dpi_front_url?: string | null;
          legal_name: string;
          nit?: string | null;
          ocr_confidence?: number | null;
          renas_certificate_url?: string | null;
          renas_expires_at?: string | null;
          reviewer_notes?: string | null;
          signature_url?: string | null;
          status?: string;
          submitted_at?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          contract_hash?: string | null;
          cui_number?: string;
          dpi_back_url?: string | null;
          dpi_front_url?: string | null;
          legal_name?: string;
          nit?: string | null;
          ocr_confidence?: number | null;
          renas_certificate_url?: string | null;
          renas_expires_at?: string | null;
          reviewer_notes?: string | null;
          signature_url?: string | null;
          status?: string;
          submitted_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          client_profile: string;
          created_at: string;
          email: string | null;
          estimated_value_gtq: number | null;
          full_name: string;
          id: string;
          payload_summary: Json;
          service_interest: string | null;
          source_module: string;
          status: string;
          whatsapp: string;
        };
        Insert: {
          client_profile?: string;
          created_at?: string;
          email?: string | null;
          estimated_value_gtq?: number | null;
          full_name: string;
          id?: string;
          payload_summary?: Json;
          service_interest?: string | null;
          source_module?: string;
          status?: string;
          whatsapp: string;
        };
        Update: {
          client_profile?: string;
          created_at?: string;
          email?: string | null;
          estimated_value_gtq?: number | null;
          full_name?: string;
          id?: string;
          payload_summary?: Json;
          service_interest?: string | null;
          source_module?: string;
          status?: string;
          whatsapp?: string;
        };
        Relationships: [];
      };
      lessons: {
        Row: {
          content_md: string | null;
          course_id: string;
          created_at: string;
          duration_minutes: number | null;
          id: string;
          is_free_preview: boolean;
          sort_order: number;
          title: string;
          video_provider: string | null;
          video_ref: string | null;
        };
        Insert: {
          content_md?: string | null;
          course_id: string;
          created_at?: string;
          duration_minutes?: number | null;
          id?: string;
          is_free_preview?: boolean;
          sort_order?: number;
          title: string;
          video_provider?: string | null;
          video_ref?: string | null;
        };
        Update: {
          content_md?: string | null;
          course_id?: string;
          created_at?: string;
          duration_minutes?: number | null;
          id?: string;
          is_free_preview?: boolean;
          sort_order?: number;
          title?: string;
          video_provider?: string | null;
          video_ref?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          parent_id: string | null;
          slug: string;
          type: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          parent_id?: string | null;
          slug: string;
          type: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          parent_id?: string | null;
          slug?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "locations_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      menu_telemetry: {
        Row: {
          block_category: string;
          click_count: number;
          id: string;
          last_clicked_at: string;
          route_path: string;
          visitor_role: string;
        };
        Insert: {
          block_category: string;
          click_count?: number;
          id?: string;
          last_clicked_at?: string;
          route_path: string;
          visitor_role?: string;
        };
        Update: {
          block_category?: string;
          click_count?: number;
          id?: string;
          last_clicked_at?: string;
          route_path?: string;
          visitor_role?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          created_at: string;
          id: string;
          item_id: string;
          item_type: string;
          order_id: string;
          quantity: number;
          title_snapshot: string;
          unit_price_gtq: number;
        };
        Insert: {
          created_at?: string;
          id?: string;
          item_id: string;
          item_type: string;
          order_id: string;
          quantity?: number;
          title_snapshot: string;
          unit_price_gtq: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          item_id?: string;
          item_type?: string;
          order_id?: string;
          quantity?: number;
          title_snapshot?: string;
          unit_price_gtq?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          buyer_tax_id: string;
          buyer_tax_name: string;
          created_at: string;
          fel_invoice_url: string | null;
          id: string;
          payment_method: string;
          recurrente_checkout_id: string | null;
          recurrente_order_id: string | null;
          shipping_address: Json | null;
          shipping_gtq: number;
          status: string;
          subtotal_gtq: number;
          total_gtq: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          buyer_tax_id?: string;
          buyer_tax_name?: string;
          created_at?: string;
          fel_invoice_url?: string | null;
          id?: string;
          payment_method?: string;
          recurrente_checkout_id?: string | null;
          recurrente_order_id?: string | null;
          shipping_address?: Json | null;
          shipping_gtq?: number;
          status?: string;
          subtotal_gtq: number;
          total_gtq: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          buyer_tax_id?: string;
          buyer_tax_name?: string;
          created_at?: string;
          fel_invoice_url?: string | null;
          id?: string;
          payment_method?: string;
          recurrente_checkout_id?: string | null;
          recurrente_order_id?: string | null;
          shipping_address?: Json | null;
          shipping_gtq?: number;
          status?: string;
          subtotal_gtq?: number;
          total_gtq?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ownership_transfers: {
        Row: {
          approved_by_admin_id: string | null;
          artwork_id: string;
          bank_transfer_proof_url: string | null;
          buyer_contact_hint: string | null;
          buyer_id: string | null;
          claim_expires_at: string | null;
          claim_token_hash: string | null;
          completed_at: string | null;
          created_at: string;
          deal_room_id: string | null;
          fee_amount_gtq: number;
          fee_payer: string;
          fee_payment_method: string | null;
          frozen_price_gtq: number;
          id: string;
          owner_visibility: string;
          recurrente_checkout_id: string | null;
          required_credits: number;
          sale_channel: string;
          seller_id: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          approved_by_admin_id?: string | null;
          artwork_id: string;
          bank_transfer_proof_url?: string | null;
          buyer_contact_hint?: string | null;
          buyer_id?: string | null;
          claim_expires_at?: string | null;
          claim_token_hash?: string | null;
          completed_at?: string | null;
          created_at?: string;
          deal_room_id?: string | null;
          fee_amount_gtq?: number;
          fee_payer?: string;
          fee_payment_method?: string | null;
          frozen_price_gtq: number;
          id?: string;
          owner_visibility?: string;
          recurrente_checkout_id?: string | null;
          required_credits?: number;
          sale_channel: string;
          seller_id: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          approved_by_admin_id?: string | null;
          artwork_id?: string;
          bank_transfer_proof_url?: string | null;
          buyer_contact_hint?: string | null;
          buyer_id?: string | null;
          claim_expires_at?: string | null;
          claim_token_hash?: string | null;
          completed_at?: string | null;
          created_at?: string;
          deal_room_id?: string | null;
          fee_amount_gtq?: number;
          fee_payer?: string;
          fee_payment_method?: string | null;
          frozen_price_gtq?: number;
          id?: string;
          owner_visibility?: string;
          recurrente_checkout_id?: string | null;
          required_credits?: number;
          sale_channel?: string;
          seller_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ownership_transfers_approved_by_admin_id_fkey";
            columns: ["approved_by_admin_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_transfers_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_transfers_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_transfers_deal_room_id_fkey";
            columns: ["deal_room_id"];
            isOneToOne: false;
            referencedRelation: "deal_rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_transfers_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      post_categories: {
        Row: {
          id: number;
          name: string;
          slug: string;
        };
        Insert: {
          id?: number;
          name: string;
          slug: string;
        };
        Update: {
          id?: number;
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      posts: {
        Row: {
          author_id: string;
          category_id: number | null;
          content_blocks: Json;
          cover_image_url: string | null;
          created_at: string;
          excerpt: string | null;
          id: string;
          is_published: boolean;
          published_at: string | null;
          slug: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          author_id: string;
          category_id?: number | null;
          content_blocks?: Json;
          cover_image_url?: string | null;
          created_at?: string;
          excerpt?: string | null;
          id?: string;
          is_published?: boolean;
          published_at?: string | null;
          slug: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          category_id?: number | null;
          content_blocks?: Json;
          cover_image_url?: string | null;
          created_at?: string;
          excerpt?: string | null;
          id?: string;
          is_published?: boolean;
          published_at?: string | null;
          slug?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "post_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      pre_registrations: {
        Row: {
          country: string | null;
          created_at: string;
          cui_number: string | null;
          dob: string | null;
          documents: Json;
          email: string;
          full_name: string | null;
          id: string;
          notes: string | null;
          phone: string | null;
          residence: string | null;
          role_requested: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          country?: string | null;
          created_at?: string;
          cui_number?: string | null;
          dob?: string | null;
          documents?: Json;
          email: string;
          full_name?: string | null;
          id?: string;
          notes?: string | null;
          phone?: string | null;
          residence?: string | null;
          role_requested?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          country?: string | null;
          created_at?: string;
          cui_number?: string | null;
          dob?: string | null;
          documents?: Json;
          email?: string;
          full_name?: string | null;
          id?: string;
          notes?: string | null;
          phone?: string | null;
          residence?: string | null;
          role_requested?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          category: string;
          created_at: string;
          credits_granted: number;
          description: string | null;
          dimensions_cm: Json | null;
          id: string;
          images_urls: string[];
          is_featured: boolean;
          price_gtq: number;
          sku: string | null;
          slug: string | null;
          status: string;
          stock_quantity: number;
          title: string;
          tutorial_url: string | null;
          updated_at: string;
          weight_kg: number;
        };
        Insert: {
          category: string;
          created_at?: string;
          credits_granted?: number;
          description?: string | null;
          dimensions_cm?: Json | null;
          id?: string;
          images_urls?: string[];
          is_featured?: boolean;
          price_gtq: number;
          sku?: string | null;
          slug?: string | null;
          status?: string;
          stock_quantity?: number;
          title: string;
          tutorial_url?: string | null;
          updated_at?: string;
          weight_kg?: number;
        };
        Update: {
          category?: string;
          created_at?: string;
          credits_granted?: number;
          description?: string | null;
          dimensions_cm?: Json | null;
          id?: string;
          images_urls?: string[];
          is_featured?: boolean;
          price_gtq?: number;
          sku?: string | null;
          slug?: string | null;
          status?: string;
          stock_quantity?: number;
          title?: string;
          tutorial_url?: string | null;
          updated_at?: string;
          weight_kg?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          achievements: string | null;
          artist_alias: string | null;
          artist_code: string | null;
          artist_quote: string | null;
          artium_credits: number;
          avatar_url: string | null;
          bio: string | null;
          birth_date: string | null;
          career_start_year: number | null;
          chronicles_url: string | null;
          cover_position_y: number;
          cover_url: string | null;
          created_at: string;
          education: string | null;
          email: string | null;
          events: string | null;
          extended_bio: string | null;
          external_payment_url: string | null;
          follower_count: number;
          full_name: string | null;
          id: string;
          influences: string | null;
          is_active: boolean;
          is_platform_featured: boolean;
          is_verified_creator: boolean;
          kyc_status: string;
          last_active_at: string;
          location_id: string | null;
          menu_usage_stats: Json;
          nationality: string | null;
          origin_place: string | null;
          pedagogical_certified: boolean;
          personalization_enabled: boolean;
          phone: string | null;
          primary_discipline: string | null;
          renas_expires_at: string | null;
          renas_verified: boolean;
          residence_place: string | null;
          roles: string[];
          showcase_expires_at: string | null;
          showcase_tier: string;
          social_links: Json;
          special_badges: string[];
          strikes_count: number;
          technique_label: string | null;
          upcoming_events: string | null;
          updated_at: string;
          view_count: number;
          volunteer_events_completed: number;
          welcome_video_url: string | null;
        };
        Insert: {
          achievements?: string | null;
          artist_alias?: string | null;
          artist_code?: string | null;
          artist_quote?: string | null;
          artium_credits?: number;
          avatar_url?: string | null;
          bio?: string | null;
          birth_date?: string | null;
          career_start_year?: number | null;
          chronicles_url?: string | null;
          cover_position_y?: number;
          cover_url?: string | null;
          created_at?: string;
          education?: string | null;
          email?: string | null;
          events?: string | null;
          extended_bio?: string | null;
          external_payment_url?: string | null;
          follower_count?: number;
          full_name?: string | null;
          id: string;
          influences?: string | null;
          is_active?: boolean;
          is_platform_featured?: boolean;
          is_verified_creator?: boolean;
          kyc_status?: string;
          last_active_at?: string;
          location_id?: string | null;
          menu_usage_stats?: Json;
          nationality?: string | null;
          origin_place?: string | null;
          pedagogical_certified?: boolean;
          personalization_enabled?: boolean;
          phone?: string | null;
          primary_discipline?: string | null;
          renas_expires_at?: string | null;
          renas_verified?: boolean;
          residence_place?: string | null;
          roles?: string[];
          showcase_expires_at?: string | null;
          showcase_tier?: string;
          social_links?: Json;
          special_badges?: string[];
          strikes_count?: number;
          technique_label?: string | null;
          upcoming_events?: string | null;
          updated_at?: string;
          view_count?: number;
          volunteer_events_completed?: number;
          welcome_video_url?: string | null;
        };
        Update: {
          achievements?: string | null;
          artist_alias?: string | null;
          artist_code?: string | null;
          artist_quote?: string | null;
          artium_credits?: number;
          avatar_url?: string | null;
          bio?: string | null;
          birth_date?: string | null;
          career_start_year?: number | null;
          chronicles_url?: string | null;
          cover_position_y?: number;
          cover_url?: string | null;
          created_at?: string;
          education?: string | null;
          email?: string | null;
          events?: string | null;
          extended_bio?: string | null;
          external_payment_url?: string | null;
          follower_count?: number;
          full_name?: string | null;
          id?: string;
          influences?: string | null;
          is_active?: boolean;
          is_platform_featured?: boolean;
          is_verified_creator?: boolean;
          kyc_status?: string;
          last_active_at?: string;
          location_id?: string | null;
          menu_usage_stats?: Json;
          nationality?: string | null;
          origin_place?: string | null;
          pedagogical_certified?: boolean;
          personalization_enabled?: boolean;
          phone?: string | null;
          primary_discipline?: string | null;
          renas_expires_at?: string | null;
          renas_verified?: boolean;
          residence_place?: string | null;
          roles?: string[];
          showcase_expires_at?: string | null;
          showcase_tier?: string;
          social_links?: Json;
          special_badges?: string[];
          strikes_count?: number;
          technique_label?: string | null;
          upcoming_events?: string | null;
          updated_at?: string;
          view_count?: number;
          volunteer_events_completed?: number;
          welcome_video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      recurrente_webhook_events: {
        Row: {
          event_id: string;
          event_type: string;
          payload: Json;
          processed_at: string;
        };
        Insert: {
          event_id: string;
          event_type: string;
          payload: Json;
          processed_at?: string;
        };
        Update: {
          event_id?: string;
          event_type?: string;
          payload?: Json;
          processed_at?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          artwork_id: string | null;
          comment: string | null;
          craft_id: string | null;
          created_at: string;
          id: string;
          rating: number;
          reviewer_id: string;
          target_profile_id: string | null;
        };
        Insert: {
          artwork_id?: string | null;
          comment?: string | null;
          craft_id?: string | null;
          created_at?: string;
          id?: string;
          rating: number;
          reviewer_id: string;
          target_profile_id?: string | null;
        };
        Update: {
          artwork_id?: string | null;
          comment?: string | null;
          craft_id?: string | null;
          created_at?: string;
          id?: string;
          rating?: number;
          reviewer_id?: string;
          target_profile_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_craft_id_fkey";
            columns: ["craft_id"];
            isOneToOne: false;
            referencedRelation: "crafts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_target_profile_id_fkey";
            columns: ["target_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      shipments: {
        Row: {
          courier: string;
          created_at: string;
          id: string;
          label_url: string | null;
          order_id: string | null;
          proof_image_url: string | null;
          status: string;
          tracking_number: string | null;
          transfer_id: string | null;
          updated_at: string;
          verified_at: string | null;
        };
        Insert: {
          courier?: string;
          created_at?: string;
          id?: string;
          label_url?: string | null;
          order_id?: string | null;
          proof_image_url?: string | null;
          status?: string;
          tracking_number?: string | null;
          transfer_id?: string | null;
          updated_at?: string;
          verified_at?: string | null;
        };
        Update: {
          courier?: string;
          created_at?: string;
          id?: string;
          label_url?: string | null;
          order_id?: string | null;
          proof_image_url?: string | null;
          status?: string;
          tracking_number?: string | null;
          transfer_id?: string | null;
          updated_at?: string;
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "shipments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shipments_transfer_id_fkey";
            columns: ["transfer_id"];
            isOneToOne: false;
            referencedRelation: "ownership_transfers";
            referencedColumns: ["id"];
          },
        ];
      };
      technique_codes: {
        Row: {
          category: string | null;
          code: string;
          created_at: string;
          id: number;
          keyword: string;
          name: string;
          requires_physical_shipping: boolean;
        };
        Insert: {
          category?: string | null;
          code: string;
          created_at?: string;
          id?: number;
          keyword?: string;
          name: string;
          requires_physical_shipping?: boolean;
        };
        Update: {
          category?: string | null;
          code?: string;
          created_at?: string;
          id?: number;
          keyword?: string;
          name?: string;
          requires_physical_shipping?: boolean;
        };
        Relationships: [];
      };
      user_events: {
        Row: {
          created_at: string;
          entity_id: string;
          entity_type: string;
          event_type: string;
          id: string;
          metadata: Json | null;
          session_key: string | null;
          user_id: string | null;
          weight: number;
        };
        Insert: {
          created_at?: string;
          entity_id: string;
          entity_type: string;
          event_type: string;
          id?: string;
          metadata?: Json | null;
          session_key?: string | null;
          user_id?: string | null;
          weight?: number;
        };
        Update: {
          created_at?: string;
          entity_id?: string;
          entity_type?: string;
          event_type?: string;
          id?: string;
          metadata?: Json | null;
          session_key?: string | null;
          user_id?: string | null;
          weight?: number;
        };
        Relationships: [
          {
            foreignKeyName: "user_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      public_artworks: {
        Row: {
          artist_id: string | null;
          audio_statement_url: string | null;
          collection_type: string | null;
          created_at: string | null;
          current_owner_id: string | null;
          description: string | null;
          dim_depth_cm: number | null;
          dim_height_cm: number | null;
          dim_width_cm: number | null;
          edition_number: number | null;
          edition_total: number | null;
          edition_type: string | null;
          external_payment_url: string | null;
          id: string | null;
          idar_code: string | null;
          is_featured: boolean | null;
          is_resale: boolean | null;
          is_series: boolean | null;
          likes_count: number | null;
          location_id: string | null;
          materials: string | null;
          media_urls: string[] | null;
          origin_level: string | null;
          owner_masked: boolean | null;
          owner_visibility: string | null;
          physical_location: string | null;
          price_gtq: number | null;
          process_media_urls: string[] | null;
          process_video_url: string | null;
          series_name: string | null;
          slug: string | null;
          status: string | null;
          technique: string | null;
          technique_code: string | null;
          title: string | null;
          updated_at: string | null;
          views_count: number | null;
          weight_kg: number | null;
          year_created: number | null;
        };
        Relationships: [];
      };
      public_certifications: {
        Row: {
          artwork_id: string | null;
          coa_available: boolean | null;
          id: string | null;
          idar_code: string | null;
          issued_at: string | null;
          owner_id: string | null;
          owner_masked: boolean | null;
          reference_value_gtq: number | null;
          service_tier: string | null;
          updated_at: string | null;
        };
        Relationships: [];
      };
      public_custody_chain: {
        Row: {
          artwork_id: string | null;
          from_owner_id: string | null;
          from_owner_masked: boolean | null;
          id: string | null;
          recorded_at: string | null;
          reference_value_gtq: number | null;
          to_owner_id: string | null;
          to_owner_masked: boolean | null;
          transfer_type: string | null;
        };
        Relationships: [];
      };
      public_enterprise_tenants: {
        Row: {
          company_name: string | null;
          slug: string | null;
          theme_config: Json | null;
        };
        Relationships: [];
      };
      public_profiles: {
        Row: {
          achievements: string | null;
          artist_alias: string | null;
          artist_code: string | null;
          artist_quote: string | null;
          avatar_url: string | null;
          bio: string | null;
          career_start_year: number | null;
          chronicles_url: string | null;
          cover_position_y: number | null;
          cover_url: string | null;
          created_at: string | null;
          education: string | null;
          events: string | null;
          extended_bio: string | null;
          external_payment_url: string | null;
          follower_count: number | null;
          full_name: string | null;
          id: string | null;
          influences: string | null;
          is_platform_featured: boolean | null;
          is_verified_creator: boolean | null;
          location_id: string | null;
          nationality: string | null;
          origin_place: string | null;
          pedagogical_certified: boolean | null;
          primary_discipline: string | null;
          renas_verified: boolean | null;
          residence_place: string | null;
          roles: string[] | null;
          showcase_tier: string | null;
          social_links: Json | null;
          special_badges: string[] | null;
          technique_label: string | null;
          upcoming_events: string | null;
          view_count: number | null;
          welcome_video_url: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profiles_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      artwork_has_open_negotiation: {
        Args: {
          p_artwork_id: string;
        };
        Returns: boolean;
      };
      calculate_required_credits: {
        Args: {
          p_price_gtq: number;
        };
        Returns: number;
      };
      complete_ownership_transfer: {
        Args: {
          p_buyer_override_id?: string | null;
          p_external_event_id?: string | null;
          p_payment_method: string;
          p_transfer_id: string;
        };
        Returns: string;
      };
      consume_artium_credits: {
        Args: {
          p_credits: number;
          p_metadata?: Json;
          p_reason: string;
          p_reference_id?: string | null;
          p_user_id: string;
        };
        Returns: number;
      };
      deal_room_seed_from_artwork: {
        Args: {
          p_artwork_id: string;
        };
        Returns: {
          frozen_price_gtq: number;
          seller_id: string;
        }[];
      };
      get_deal_counterparties: {
        Args: {
          p_deal_room_ids: string[];
        };
        Returns: {
          avatar_url: string | null;
          counterparty_id: string | null;
          counterparty_role: string;
          deal_room_id: string;
          display_name: string;
          is_masked: boolean;
          is_verified_creator: boolean;
        }[];
      };
      grant_artium_credits: {
        Args: {
          p_credits: number;
          p_external_event_id?: string | null;
          p_metadata?: Json;
          p_reason: string;
          p_reference_id?: string | null;
          p_user_id: string;
        };
        Returns: number;
      };
      has_role: {
        Args: {
          p_role: string;
        };
        Returns: boolean;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_api_client: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_direct_client_write: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      owner_identity_visible: {
        Args: {
          p_owner_id: string;
          p_visibility: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
