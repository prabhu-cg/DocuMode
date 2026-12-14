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
      contact_messages: {
        Row: {
          created_at: string
          email: string
          fingerprint: string
          id: string
          message: string
          name: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          email: string
          fingerprint: string
          message: string
          name: string
          topic: string
        }
        Update: Record<string, never>
        Relationships: []
      }
      waitlist_entries: {
        Row: {
          created_at: string
          email: string
          id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          email: string
          source: string
        }
        Update: Record<string, never>
        Relationships: []
      }
      assets: {
        Row: {
          byte_size: number
          checksum_sha256: string
          created_at: string
          design_system_id: string
          external_id: string | null
          id: string
          media_type: string
          name: string
          provenance: NonNullable<Json>
          scan_status: string
          source_id: string | null
          storage_path: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          byte_size: number
          checksum_sha256: string
          created_at?: string
          design_system_id: string
          external_id?: string | null
          id?: string
          media_type: string
          name: string
          provenance?: NonNullable<Json>
          scan_status?: string
          source_id?: string | null
          storage_path: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          byte_size?: number
          checksum_sha256?: string
          created_at?: string
          design_system_id?: string
          external_id?: string | null
          id?: string
          media_type?: string
          name?: string
          provenance?: NonNullable<Json>
          scan_status?: string
          source_id?: string | null
          storage_path?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_design_system_id_workspace_id_fkey"
            columns: ["design_system_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "design_systems"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "assets_source_id_workspace_id_fkey"
            columns: ["source_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: []
      }
      component_properties: {
        Row: {
          component_id: string
          created_at: string
          default_value: Json | null
          external_id: string
          field_status: NonNullable<Json>
          id: string
          name: string
          options: Json | null
          position: number
          type: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          component_id: string
          created_at?: string
          default_value?: Json | null
          external_id: string
          field_status?: NonNullable<Json>
          id?: string
          name: string
          options?: Json | null
          position?: number
          type: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          component_id?: string
          created_at?: string
          default_value?: Json | null
          external_id?: string
          field_status?: NonNullable<Json>
          id?: string
          name?: string
          options?: Json | null
          position?: number
          type?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "component_properties_component_id_workspace_id_fkey"
            columns: ["component_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "components"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      component_variants: {
        Row: {
          size: NonNullable<Json> | null
          component_id: string
          created_at: string
          external_id: string
          id: string
          name: string
          position: number
          property_values: NonNullable<Json>
          provenance: NonNullable<Json>
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          size?: NonNullable<Json> | null
          component_id: string
          created_at?: string
          external_id: string
          id?: string
          name: string
          position?: number
          property_values?: NonNullable<Json>
          provenance?: NonNullable<Json>
          updated_at?: string
          workspace_id: string
        }
        Update: {
          size?: NonNullable<Json> | null
          component_id?: string
          created_at?: string
          external_id?: string
          id?: string
          name?: string
          position?: number
          property_values?: NonNullable<Json>
          provenance?: NonNullable<Json>
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "component_variants_component_id_workspace_id_fkey"
            columns: ["component_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "components"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      components: {
        Row: {
          size: NonNullable<Json> | null
          preview_external_id: string | null
          links: NonNullable<Json> | null
          content_hash: string | null
          created_at: string
          description: string | null
          design_system_id: string
          external_id: string
          field_status: NonNullable<Json>
          id: string
          kind: string
          last_snapshot_id: string | null
          name: string
          page_path: string[]
          provenance: NonNullable<Json>
          removed_at: string | null
          source_id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          size?: NonNullable<Json> | null
          preview_external_id?: string | null
          links?: NonNullable<Json> | null
          content_hash?: string | null
          created_at?: string
          description?: string | null
          design_system_id: string
          external_id: string
          field_status?: NonNullable<Json>
          id?: string
          kind: string
          last_snapshot_id?: string | null
          name: string
          page_path?: string[]
          provenance?: NonNullable<Json>
          removed_at?: string | null
          source_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          size?: NonNullable<Json> | null
          preview_external_id?: string | null
          links?: NonNullable<Json> | null
          content_hash?: string | null
          created_at?: string
          description?: string | null
          design_system_id?: string
          external_id?: string
          field_status?: NonNullable<Json>
          id?: string
          kind?: string
          last_snapshot_id?: string | null
          name?: string
          page_path?: string[]
          provenance?: NonNullable<Json>
          removed_at?: string | null
          source_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "components_design_system_id_workspace_id_fkey"
            columns: ["design_system_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "design_systems"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "components_last_snapshot_id_workspace_id_fkey"
            columns: ["last_snapshot_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "import_snapshots"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "components_source_id_design_system_id_fkey"
            columns: ["source_id", "design_system_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id", "design_system_id"]
          },
          {
            foreignKeyName: "components_source_id_workspace_id_fkey"
            columns: ["source_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      design_systems: {
        Row: {
          template: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          slug: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          template?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          template?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "design_systems_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "design_systems_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      doc_blocks: {
        Row: {
          basis: string
          generation_key: string | null
          content: NonNullable<Json>
          created_at: string
          edited_at: string | null
          id: string
          origin: Database["public"]["Enums"]["content_origin"]
          page_id: string
          position: number
          type: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          basis?: string
          generation_key?: string | null
          content?: NonNullable<Json>
          created_at?: string
          edited_at?: string | null
          id?: string
          origin?: Database["public"]["Enums"]["content_origin"]
          page_id: string
          position?: number
          type: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          basis?: string
          generation_key?: string | null
          content?: NonNullable<Json>
          created_at?: string
          edited_at?: string | null
          id?: string
          origin?: Database["public"]["Enums"]["content_origin"]
          page_id?: string
          position?: number
          type?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doc_blocks_page_id_workspace_id_fkey"
            columns: ["page_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "doc_pages"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      doc_pages: {
        Row: {
          generated_at: string | null
          component_id: string | null
          created_at: string
          design_system_id: string
          id: string
          origin: Database["public"]["Enums"]["content_origin"]
          parent_id: string | null
          position: number
          slug: string
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          generated_at?: string | null
          component_id?: string | null
          created_at?: string
          design_system_id: string
          id?: string
          origin?: Database["public"]["Enums"]["content_origin"]
          parent_id?: string | null
          position?: number
          slug: string
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          generated_at?: string | null
          component_id?: string | null
          created_at?: string
          design_system_id?: string
          id?: string
          origin?: Database["public"]["Enums"]["content_origin"]
          parent_id?: string | null
          position?: number
          slug?: string
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doc_pages_component_id_design_system_id_fkey"
            columns: ["component_id", "design_system_id"]
            isOneToOne: false
            referencedRelation: "components"
            referencedColumns: ["id", "design_system_id"]
          },
          {
            foreignKeyName: "doc_pages_design_system_id_workspace_id_fkey"
            columns: ["design_system_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "design_systems"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "doc_pages_parent_id_design_system_id_fkey"
            columns: ["parent_id", "design_system_id"]
            isOneToOne: false
            referencedRelation: "doc_pages"
            referencedColumns: ["id", "design_system_id"]
          },
        ]
      }
      import_jobs: {
        Row: {
          summary: NonNullable<Json> | null
          attempts: number
          created_at: string
          error_code: string | null
          error_message: string | null
          finished_at: string | null
          id: string
          idempotency_key: string
          requested_by: string | null
          snapshot_id: string | null
          source_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["import_job_status"]
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          summary?: NonNullable<Json> | null
          attempts?: number
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          idempotency_key: string
          requested_by?: string | null
          snapshot_id?: string | null
          source_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["import_job_status"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          summary?: NonNullable<Json> | null
          attempts?: number
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          idempotency_key?: string
          requested_by?: string | null
          snapshot_id?: string | null
          source_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["import_job_status"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_jobs_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_jobs_snapshot_id_workspace_id_fkey"
            columns: ["snapshot_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "import_snapshots"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "import_jobs_source_id_workspace_id_fkey"
            columns: ["source_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      import_snapshots: {
        Row: {
          adapter_version: string
          byte_size: number
          canonical_schema_version: string
          canonical_storage_path: string
          checksum_sha256: string
          created_at: string
          created_by: string | null
          id: string
          raw_storage_path: string
          source_id: string
          warnings: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          adapter_version: string
          byte_size: number
          canonical_schema_version: string
          canonical_storage_path: string
          checksum_sha256: string
          created_at?: string
          created_by?: string | null
          id?: string
          raw_storage_path: string
          source_id: string
          warnings?: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          adapter_version?: string
          byte_size?: number
          canonical_schema_version?: string
          canonical_storage_path?: string
          checksum_sha256?: string
          created_at?: string
          created_by?: string | null
          id?: string
          raw_storage_path?: string
          source_id?: string
          warnings?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_snapshots_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_snapshots_source_id_workspace_id_fkey"
            columns: ["source_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      publications: {
        Row: {
          content: NonNullable<Json> | null
          template: string | null
          content_storage_path: string | null
          created_at: string
          design_system_id: string
          id: string
          published_at: string | null
          published_by: string | null
          slug: string
          status: string
          updated_at: string
          version: number
          visibility: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json> | null
          template?: string | null
          content_storage_path?: string | null
          created_at?: string
          design_system_id: string
          id?: string
          published_at?: string | null
          published_by?: string | null
          slug: string
          status?: string
          updated_at?: string
          version: number
          visibility?: string
          workspace_id: string
        }
        Update: {
          content?: NonNullable<Json> | null
          template?: string | null
          content_storage_path?: string | null
          created_at?: string
          design_system_id?: string
          id?: string
          published_at?: string | null
          published_by?: string | null
          slug?: string
          status?: string
          updated_at?: string
          version?: number
          visibility?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "publications_design_system_id_workspace_id_fkey"
            columns: ["design_system_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "design_systems"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "publications_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      source_relationships: {
        Row: {
          created_at: string
          design_system_id: string
          from_external_id: string
          id: string
          last_snapshot_id: string | null
          source_id: string
          to_external_id: string
          type: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          design_system_id: string
          from_external_id: string
          id?: string
          last_snapshot_id?: string | null
          source_id: string
          to_external_id: string
          type: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          design_system_id?: string
          from_external_id?: string
          id?: string
          last_snapshot_id?: string | null
          source_id?: string
          to_external_id?: string
          type?: string
          workspace_id?: string
        }
        Relationships: []
      }
      sources: {
        Row: {
          adapter_id: string
          config: NonNullable<Json>
          created_at: string
          design_system_id: string
          display_name: string
          id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          adapter_id: string
          config?: NonNullable<Json>
          created_at?: string
          design_system_id: string
          display_name: string
          id?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          adapter_id?: string
          config?: NonNullable<Json>
          created_at?: string
          design_system_id?: string
          display_name?: string
          id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sources_design_system_id_workspace_id_fkey"
            columns: ["design_system_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "design_systems"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          id: string
          plan: string
          provider: string | null
          provider_customer_id: string | null
          provider_subscription_id: string | null
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          plan?: string
          provider?: string | null
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          plan?: string
          provider?: string | null
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tokens: {
        Row: {
          code_syntax: NonNullable<Json> | null
          content_hash: string | null
          created_at: string
          description: string | null
          design_system_id: string
          external_id: string
          field_status: NonNullable<Json>
          group_path: string[]
          id: string
          last_snapshot_id: string | null
          name: string
          provenance: NonNullable<Json>
          removed_at: string | null
          source_id: string
          type: string
          updated_at: string
          values: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          code_syntax?: NonNullable<Json> | null
          content_hash?: string | null
          created_at?: string
          description?: string | null
          design_system_id: string
          external_id: string
          field_status?: NonNullable<Json>
          group_path?: string[]
          id?: string
          last_snapshot_id?: string | null
          name: string
          provenance?: NonNullable<Json>
          removed_at?: string | null
          source_id: string
          type: string
          updated_at?: string
          values: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          code_syntax?: NonNullable<Json> | null
          content_hash?: string | null
          created_at?: string
          description?: string | null
          design_system_id?: string
          external_id?: string
          field_status?: NonNullable<Json>
          group_path?: string[]
          id?: string
          last_snapshot_id?: string | null
          name?: string
          provenance?: NonNullable<Json>
          removed_at?: string | null
          source_id?: string
          type?: string
          updated_at?: string
          values?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tokens_design_system_id_workspace_id_fkey"
            columns: ["design_system_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "design_systems"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "tokens_last_snapshot_id_workspace_id_fkey"
            columns: ["last_snapshot_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "import_snapshots"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "tokens_source_id_design_system_id_fkey"
            columns: ["source_id", "design_system_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id", "design_system_id"]
          },
          {
            foreignKeyName: "tokens_source_id_workspace_id_fkey"
            columns: ["source_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      workspace_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["workspace_role"]
          token_hash: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          revoked_at?: string | null
          role: Database["public"]["Enums"]["workspace_role"]
          token_hash: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["workspace_role"]
          token_hash?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invitations_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_invitations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["workspace_role"]
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: string }
      apply_import: {
        Args: {
          p_assets: Json
          p_components: Json
          p_design_system_id: string
          p_relationships: Json
          p_snapshot_id: string
          p_source_id: string
          p_tokens: Json
        }
        Returns: Json
      }
      publish_documentation: {
        Args: {
          p_content: Json
          p_design_system_id: string
          p_slug: string
          p_template: string
        }
        Returns: string
      }
      save_doc_blocks: {
        Args: { p_blocks: Json; p_expected: string; p_page_id: string }
        Returns: string
      }
      consume_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      create_workspace: {
        Args: { p_name: string; p_slug: string }
        Returns: string
      }
      get_invitation: {
        Args: { p_token: string }
        Returns: {
          invited_role: Database["public"]["Enums"]["workspace_role"]
          status: string
          workspace_name: string
        }[]
      }
    }
    Enums: {
      content_origin: "generated" | "manual"
      import_job_status:
        | "queued"
        | "running"
        | "succeeded"
        | "failed"
        | "cancelled"
      workspace_role: "owner" | "admin" | "editor" | "viewer"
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
      content_origin: ["generated", "manual"],
      import_job_status: [
        "queued",
        "running",
        "succeeded",
        "failed",
        "cancelled",
      ],
      workspace_role: ["owner", "admin", "editor", "viewer"],
    },
  },
} as const
