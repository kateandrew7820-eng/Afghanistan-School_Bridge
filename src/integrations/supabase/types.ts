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
      academic_years: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string
          id: string
          name: string
          school_id: string
          start_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date: string
          id?: string
          name: string
          school_id: string
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string
          id?: string
          name?: string
          school_id?: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academic_years_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          content: string
          created_at: string
          created_by: string
          id: string
          is_published: boolean | null
          priority: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          created_by: string
          id?: string
          is_published?: boolean | null
          priority?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string
          id?: string
          is_published?: boolean | null
          priority?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      approval_requests: {
        Row: {
          action_token: string
          applicant_email: string
          applicant_full_name: string | null
          applicant_role: string
          applicant_user_id: string
          approver_email: string
          approver_label: string
          created_at: string
          decided_at: string | null
          decided_by_email: string | null
          decision_note: string | null
          district: string | null
          email_sent_at: string | null
          id: string
          phone_number: string | null
          province: string | null
          school_name: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_token?: string
          applicant_email: string
          applicant_full_name?: string | null
          applicant_role: string
          applicant_user_id: string
          approver_email: string
          approver_label: string
          created_at?: string
          decided_at?: string | null
          decided_by_email?: string | null
          decision_note?: string | null
          district?: string | null
          email_sent_at?: string | null
          id?: string
          phone_number?: string | null
          province?: string | null
          school_name?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          action_token?: string
          applicant_email?: string
          applicant_full_name?: string | null
          applicant_role?: string
          applicant_user_id?: string
          approver_email?: string
          approver_label?: string
          created_at?: string
          decided_at?: string | null
          decided_by_email?: string | null
          decision_note?: string | null
          district?: string | null
          email_sent_at?: string | null
          id?: string
          phone_number?: string | null
          province?: string | null
          school_name?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      assessments: {
        Row: {
          academic_year_id: string
          assessment_date: string
          created_at: string
          created_by: string | null
          id: string
          max_score: number
          school_id: string
          section_id: string
          status: string
          subject_id: string
          term: string
          title: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          assessment_date?: string
          created_at?: string
          created_by?: string | null
          id?: string
          max_score?: number
          school_id: string
          section_id: string
          status?: string
          subject_id: string
          term?: string
          title: string
          updated_at?: string
          weight?: number
        }
        Update: {
          academic_year_id?: string
          assessment_date?: string
          created_at?: string
          created_by?: string | null
          id?: string
          max_score?: number
          school_id?: string
          section_id?: string
          status?: string
          subject_id?: string
          term?: string
          title?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "assessments_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          academic_year_id: string
          attendance_date: string
          created_at: string
          id: string
          note: string | null
          recorded_by: string | null
          school_id: string
          section_id: string
          status: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          attendance_date?: string
          created_at?: string
          id?: string
          note?: string | null
          recorded_by?: string | null
          school_id: string
          section_id: string
          status?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          academic_year_id?: string
          attendance_date?: string
          created_at?: string
          id?: string
          note?: string | null
          recorded_by?: string | null
          school_id?: string
          section_id?: string
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      center_documents: {
        Row: {
          category: string | null
          created_at: string
          created_by: string
          description: string | null
          file_name: string
          file_path: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          file_name: string
          file_path: string
          id?: string
          title: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          file_name?: string
          file_path?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      chat_blocks: {
        Row: {
          blocked_user_id: string
          blocker_user_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_user_id: string
          blocker_user_id: string
          created_at?: string
        }
        Update: {
          blocked_user_id?: string
          blocker_user_id?: string
          created_at?: string
        }
        Relationships: []
      }
      chat_contacts: {
        Row: {
          contact_user_id: string
          created_at: string
          owner_user_id: string
        }
        ComputedFields: never
        Insert: {
          contact_user_id: string
          created_at?: string
          owner_user_id: string
        }
        Update: {
          contact_user_id?: string
          created_at?: string
          owner_user_id?: string
        }
        Relationships: []
      }
      chat_discovery_limits: {
        Row: {
          attempts: number
          user_id: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          attempts: number
          user_id: string
          window_started_at: string
        }
        Update: {
          attempts?: number
          user_id?: string
          window_started_at?: string
        }
        Relationships: []
      }
      chat_reports: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          reason: string
          reported_user_id: string
          reporter_user_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          reason: string
          reported_user_id: string
          reporter_user_id: string
          status?: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          reason?: string
          reported_user_id?: string
          reporter_user_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reports_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string
          muted_until: string | null
          role: Database["public"]["Enums"]["conversation_member_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string
          muted_until?: string | null
          role?: Database["public"]["Enums"]["conversation_member_role"]
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string
          muted_until?: string | null
          role?: Database["public"]["Enums"]["conversation_member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          avatar_url: string | null
          created_at: string
          created_by: string
          id: string
          last_message_at: string
          title: string | null
          type: Database["public"]["Enums"]["conversation_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          created_by: string
          id?: string
          last_message_at?: string
          title?: string | null
          type: Database["public"]["Enums"]["conversation_type"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          created_by?: string
          id?: string
          last_message_at?: string
          title?: string | null
          type?: Database["public"]["Enums"]["conversation_type"]
          updated_at?: string
        }
        Relationships: []
      }
      deadlines: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          due_date: string
          id: string
          is_active: boolean | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          due_date: string
          id?: string
          is_active?: boolean | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string
          id?: string
          is_active?: boolean | null
          title?: string
        }
        Relationships: []
      }
      districts: {
        Row: {
          code: string | null
          created_at: string
          id: string
          name: string
          province_id: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          id?: string
          name: string
          province_id: string
        }
        Update: {
          code?: string | null
          created_at?: string
          id?: string
          name?: string
          province_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "districts_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          academic_year_id: string
          created_at: string
          created_by: string | null
          enrollment_date: string
          id: string
          notes: string | null
          school_id: string
          section_id: string
          status: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          created_at?: string
          created_by?: string | null
          enrollment_date?: string
          id?: string
          notes?: string | null
          school_id: string
          section_id: string
          status?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          academic_year_id?: string
          created_at?: string
          created_by?: string | null
          enrollment_date?: string
          id?: string
          notes?: string | null
          school_id?: string
          section_id?: string
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      form_submissions: {
        Row: {
          created_at: string
          current_stage: Database["public"]["Enums"]["review_stage"]
          district: string | null
          form_data: NonNullable<Json>
          form_type: string
          id: string
          province: string | null
          rejection_reason: string | null
          school_id: string
          status: string | null
          submitted_by: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_stage?: Database["public"]["Enums"]["review_stage"]
          district?: string | null
          form_data?: NonNullable<Json>
          form_type: string
          id?: string
          province?: string | null
          rejection_reason?: string | null
          school_id: string
          status?: string | null
          submitted_by: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_stage?: Database["public"]["Enums"]["review_stage"]
          district?: string | null
          form_data?: NonNullable<Json>
          form_type?: string
          id?: string
          province?: string | null
          rejection_reason?: string | null
          school_id?: string
          status?: string | null
          submitted_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "form_submissions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      grade_levels: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number
          id: string
          name: string
          school_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          id?: string
          name: string
          school_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          id?: string
          name?: string
          school_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grade_levels_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      marks: {
        Row: {
          assessment_id: string
          created_at: string
          id: string
          recorded_by: string | null
          remark: string | null
          school_id: string
          score: number | null
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          created_at?: string
          id?: string
          recorded_by?: string | null
          remark?: string | null
          school_id: string
          score?: number | null
          student_id: string
          updated_at?: string
        }
        Update: {
          assessment_id?: string
          created_at?: string
          id?: string
          recorded_by?: string | null
          remark?: string | null
          school_id?: string
          score?: number | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marks_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          conversation_id: string
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reads: {
        Row: {
          message_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          message_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          message_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reads_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment_mime: string | null
          attachment_name: string | null
          attachment_size: number | null
          attachment_url: string | null
          body: string | null
          client_id: string | null
          conversation_id: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          reply_to_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_mime?: string | null
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_url?: string | null
          body?: string | null
          client_id?: string | null
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          reply_to_id?: string | null
          sender_id: string
        }
        Update: {
          attachment_mime?: string | null
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_url?: string | null
          body?: string | null
          client_id?: string | null
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          reply_to_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      nesp_reference: {
        Row: {
          baseline_value: number | null
          category: string
          created_at: string
          id: string
          metric_key: string
          metric_label_fa: string
          notes_fa: string | null
          source_page: number | null
          target_value: number | null
          target_year: number | null
          unit: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baseline_value?: number | null
          category: string
          created_at?: string
          id?: string
          metric_key: string
          metric_label_fa: string
          notes_fa?: string | null
          source_page?: number | null
          target_value?: number | null
          target_year?: number | null
          unit?: string | null
          updated_at?: string
        }
        Update: {
          baseline_value?: number | null
          category?: string
          created_at?: string
          id?: string
          metric_key?: string
          metric_label_fa?: string
          notes_fa?: string | null
          source_page?: number | null
          target_value?: number | null
          target_year?: number | null
          unit?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pinned_messages: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          message_id: string
          pinned_by: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          message_id: string
          pinned_by: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          message_id?: string
          pinned_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "pinned_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pinned_messages_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          district: string | null
          district_id: string | null
          full_name: string | null
          id: string
          is_profile_completed: boolean | null
          phone_number: string | null
          profile_answers: Json | null
          profile_completed_at: string | null
          profile_completion_skipped: boolean | null
          profile_skipped_at: string | null
          province: string | null
          province_id: string | null
          rejection_reason: string | null
          role: string | null
          school_id: string | null
          school_name: string | null
          status: string | null
          updated_at: string
          user_id: string
          verified_at: string | null
          verified_by_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district?: string | null
          district_id?: string | null
          full_name?: string | null
          id?: string
          is_profile_completed?: boolean | null
          phone_number?: string | null
          profile_answers?: Json | null
          profile_completed_at?: string | null
          profile_completion_skipped?: boolean | null
          profile_skipped_at?: string | null
          province?: string | null
          province_id?: string | null
          rejection_reason?: string | null
          role?: string | null
          school_id?: string | null
          school_name?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
          verified_at?: string | null
          verified_by_user_id?: string | null
        }
        Update: {
          created_at?: string
          district?: string | null
          district_id?: string | null
          full_name?: string | null
          id?: string
          is_profile_completed?: boolean | null
          phone_number?: string | null
          profile_answers?: Json | null
          profile_completed_at?: string | null
          profile_completion_skipped?: boolean | null
          profile_skipped_at?: string | null
          province?: string | null
          province_id?: string | null
          rejection_reason?: string | null
          role?: string | null
          school_id?: string | null
          school_name?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          verified_by_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_profiles_school"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
        ]
      }
      provinces: {
        Row: {
          code: string | null
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          code?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      report_submissions: {
        Row: {
          created_at: string
          current_stage: Database["public"]["Enums"]["review_stage"]
          description: string | null
          district: string | null
          file_name: string
          file_path: string
          id: string
          province: string | null
          rejection_reason: string | null
          school_id: string
          status: string | null
          submitted_by: string
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_stage?: Database["public"]["Enums"]["review_stage"]
          description?: string | null
          district?: string | null
          file_name: string
          file_path: string
          id?: string
          province?: string | null
          rejection_reason?: string | null
          school_id: string
          status?: string | null
          submitted_by: string
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          current_stage?: Database["public"]["Enums"]["review_stage"]
          description?: string | null
          district?: string | null
          file_name?: string
          file_path?: string
          id?: string
          province?: string | null
          rejection_reason?: string | null
          school_id?: string
          status?: string | null
          submitted_by?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_submissions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          code: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          district: string | null
          district_id: string | null
          id: string
          is_active: boolean | null
          name: string
          province: string | null
          province_id: string | null
          shift: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          district?: string | null
          district_id?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          province?: string | null
          province_id?: string | null
          shift?: string
          updated_at?: string
        }
        Update: {
          code?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          district?: string | null
          district_id?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          province?: string | null
          province_id?: string | null
          shift?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schools_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schools_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
        ]
      }
      sections: {
        Row: {
          academic_year_id: string
          capacity: number
          created_at: string
          created_by: string | null
          grade_level_id: string
          homeroom_teacher_id: string | null
          id: string
          name: string
          school_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          capacity?: number
          created_at?: string
          created_by?: string | null
          grade_level_id: string
          homeroom_teacher_id?: string | null
          id?: string
          name: string
          school_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          academic_year_id?: string
          capacity?: number
          created_at?: string
          created_by?: string | null
          grade_level_id?: string
          homeroom_teacher_id?: string | null
          id?: string
          name?: string
          school_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sections_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sections_grade_level_id_fkey"
            columns: ["grade_level_id"]
            isOneToOne: false
            referencedRelation: "grade_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sections_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      signup_challenges: {
        Row: {
          correct_number: number
          created_at: string
          decoys: number[]
          email: string
          expires_at: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correct_number: number
          created_at?: string
          decoys: number[]
          email: string
          expires_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          correct_number?: number
          created_at?: string
          decoys?: number[]
          email?: string
          expires_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      statistics_submissions: {
        Row: {
          academic_year: string
          attendance_rate: number | null
          created_at: string
          current_stage: Database["public"]["Enums"]["review_stage"]
          district: string | null
          female_students: number | null
          id: string
          male_students: number | null
          notes: string | null
          province: string | null
          rejection_reason: string | null
          school_id: string
          status: string | null
          submitted_by: string
          total_students: number | null
          total_teachers: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          attendance_rate?: number | null
          created_at?: string
          current_stage?: Database["public"]["Enums"]["review_stage"]
          district?: string | null
          female_students?: number | null
          id?: string
          male_students?: number | null
          notes?: string | null
          province?: string | null
          rejection_reason?: string | null
          school_id: string
          status?: string | null
          submitted_by: string
          total_students?: number | null
          total_teachers?: number | null
          updated_at?: string
        }
        Update: {
          academic_year?: string
          attendance_rate?: number | null
          created_at?: string
          current_stage?: Database["public"]["Enums"]["review_stage"]
          district?: string | null
          female_students?: number | null
          id?: string
          male_students?: number | null
          notes?: string | null
          province?: string | null
          rejection_reason?: string | null
          school_id?: string
          status?: string | null
          submitted_by?: string
          total_students?: number | null
          total_teachers?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "statistics_submissions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          father_name: string | null
          full_name: string
          gender: string
          guardian_name: string | null
          guardian_phone: string | null
          id: string
          national_id: string | null
          school_id: string
          status: string
          student_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          father_name?: string | null
          full_name: string
          gender?: string
          guardian_name?: string | null
          guardian_phone?: string | null
          id?: string
          national_id?: string | null
          school_id: string
          status?: string
          student_code: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          father_name?: string | null
          full_name?: string
          gender?: string
          guardian_name?: string | null
          guardian_phone?: string | null
          id?: string
          national_id?: string | null
          school_id?: string
          status?: string
          student_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          code: string | null
          created_at: string
          created_by: string | null
          description: string | null
          grade_level_id: string | null
          id: string
          name: string
          school_id: string
          status: string
          updated_at: string
          weekly_hours: number
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          grade_level_id?: string | null
          id?: string
          name: string
          school_id: string
          status?: string
          updated_at?: string
          weekly_hours?: number
        }
        Update: {
          code?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          grade_level_id?: string | null
          id?: string
          name?: string
          school_id?: string
          status?: string
          updated_at?: string
          weekly_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "subjects_grade_level_id_fkey"
            columns: ["grade_level_id"]
            isOneToOne: false
            referencedRelation: "grade_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subjects_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      submission_comments: {
        Row: {
          author_user_id: string
          body: string
          created_at: string
          id: string
          submission_id: string
          submission_table: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_user_id: string
          body: string
          created_at?: string
          id?: string
          submission_id: string
          submission_table: string
          updated_at?: string
        }
        Update: {
          author_user_id?: string
          body?: string
          created_at?: string
          id?: string
          submission_id?: string
          submission_table?: string
          updated_at?: string
        }
        Relationships: []
      }
      submission_events: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          from_stage: Database["public"]["Enums"]["review_stage"] | null
          id: string
          note: string | null
          submission_id: string
          submission_table: string
          to_stage: Database["public"]["Enums"]["review_stage"] | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          from_stage?: Database["public"]["Enums"]["review_stage"] | null
          id?: string
          note?: string | null
          submission_id: string
          submission_table: string
          to_stage?: Database["public"]["Enums"]["review_stage"] | null
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          from_stage?: Database["public"]["Enums"]["review_stage"] | null
          id?: string
          note?: string | null
          submission_id?: string
          submission_table?: string
          to_stage?: Database["public"]["Enums"]["review_stage"] | null
        }
        Relationships: []
      }
      teacher_assignments: {
        Row: {
          academic_year_id: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          school_id: string
          section_id: string
          status: string
          subject_id: string
          teacher_user_id: string
          updated_at: string
          weekly_hours: number
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          school_id: string
          section_id: string
          status?: string
          subject_id: string
          teacher_user_id: string
          updated_at?: string
          weekly_hours?: number
        }
        Update: {
          academic_year_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          school_id?: string
          section_id?: string
          status?: string
          subject_id?: string
          teacher_user_id?: string
          updated_at?: string
          weekly_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "teacher_assignments_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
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
      submission_listing: {
        Row: {
          created_at: string | null
          current_stage: Database["public"]["Enums"]["review_stage"] | null
          district: string | null
          id: string | null
          province: string | null
          school_id: string | null
          school_name: string | null
          status: string | null
          title: string | null
          type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_chat_contact: {
        Args: { _contact_user_id: string }
        Returns: undefined
      }
      add_chat_contact_by_email: {
        Args: { _email: string }
        Returns: {
          full_name: string
          role: string
          user_id: string
        }[]
      }
      admin_update_profile_status: {
        Args: {
          _rejection_reason?: string
          _status: string
          _target_user_id: string
        }
        Returns: boolean
      }
      block_chat_user: {
        Args: { _blocked_user_id: string }
        Returns: undefined
      }
      can_access_submission: {
        Args: { _id: string; _table: string }
        Returns: boolean
      }
      can_manage_academics: { Args: { _school_id: string }; Returns: boolean }
      can_read_academics: { Args: { _school_id: string }; Returns: boolean }
      can_record_academics: { Args: { _school_id: string }; Returns: boolean }
      can_send_chat_message: {
        Args: { _conversation: string; _sender: string }
        Returns: boolean
      }
      chat_unread_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          conversation_id: string
          unread_count: number
        }[]
      }
      chat_users_blocked: {
        Args: { _other: string; _user: string }
        Returns: boolean
      }
      consume_chat_discovery_attempt: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      create_direct_chat_by_email: { Args: { _email: string }; Returns: string }
      find_chat_user_by_email: {
        Args: { _email: string }
        Returns: {
          full_name: string
          role: string
          user_id: string
        }[]
      }
      get_academic_admin_rollup: {
        Args: {
          _academic_year?: string
          _district?: string
          _gender?: string
          _level: string
          _province?: string
          _subject?: string
        }
        Returns: Json
      }
      get_chat_contact_details: {
        Args: { _contact_user_id: string }
        Returns: {
          email: string
          full_name: string
          mutual: boolean
          phone_number: string
          role: string
          user_id: string
        }[]
      }
      get_chat_member_profiles: {
        Args: { _user_ids: string[] }
        Returns: {
          full_name: string
          role: string
          user_id: string
        }[]
      }
      get_submissions_summary: {
        Args: {
          _district?: string
          _from?: string
          _province?: string
          _q?: string
          _school_id?: string
          _stage?: string
          _status?: string
          _to?: string
          _type?: string
        }
        Returns: Json
      }
      get_user_conversations: {
        Args: { _limit?: number; _offset?: number }
        Returns: Json
      }
      get_user_district: { Args: { _user_id: string }; Returns: string }
      get_user_province: { Args: { _user_id: string }; Returns: string }
      get_user_school_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_conversation_admin: {
        Args: { _conv: string; _user: string }
        Returns: boolean
      }
      is_conversation_member: {
        Args: { _conv: string; _user: string }
        Returns: boolean
      }
      list_chat_contacts: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          role: string
          user_id: string
        }[]
      }
      list_pending_profile_reviews: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          district: string
          full_name: string
          id: string
          phone_number: string
          province: string
          role: string
          school_addition_request: string
          school_id: string
          school_name: string
          status: string
          user_id: string
        }[]
      }
      my_approval_request_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          approver_label: string
          created_at: string
          decided_at: string
          decision_note: string
          status: string
        }[]
      }
      report_chat_user: {
        Args: {
          _conversation_id: string
          _reason: string
          _reported_user_id: string
        }
        Returns: string
      }
      search_schools_for_onboarding: {
        Args: {
          _district_id?: string
          _limit?: number
          _province_id?: string
          _search?: string
        }
        Returns: {
          code: string
          district: string
          district_id: string
          id: string
          name: string
          province: string
          province_id: string
        }[]
      }
      submit_own_profile: {
        Args: {
          _district_id?: string
          _full_name: string
          _phone_number: string
          _profile_answers?: Json
          _province_id?: string
          _role: string
          _school_id?: string
          _school_name?: string
          _school_not_listed?: boolean
        }
        Returns: undefined
      }
      submit_own_profile_v2: {
        Args: {
          _district_id?: string
          _full_name: string
          _phone_number: string
          _profile_answers?: Json
          _province_id?: string
          _role: string
          _school_id?: string
          _school_name?: string
          _school_not_listed?: boolean
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "school"
        | "teacher"
        | "principal"
        | "district_admin"
        | "province_admin"
        | "ministry_admin"
        | "student"
      conversation_member_role: "member" | "admin"
      conversation_type: "direct" | "group"
      review_stage:
        | "school"
        | "district"
        | "province"
        | "ministry"
        | "completed"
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
      app_role: [
        "admin",
        "school",
        "teacher",
        "principal",
        "district_admin",
        "province_admin",
        "ministry_admin",
        "student",
      ],
      conversation_member_role: ["member", "admin"],
      conversation_type: ["direct", "group"],
      review_stage: ["school", "district", "province", "ministry", "completed"],
    },
  },
} as const
