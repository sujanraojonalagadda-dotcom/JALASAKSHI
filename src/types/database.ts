export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DbUserRole =
  | 'ADMINISTRATOR'
  | 'FIELD_WORKER'
  | 'VILLAGE_VOLUNTEER'
  | 'CITIZEN';

export type AccountStatus = 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'INACTIVE';

export type ComplaintStatus =
  | 'Submitted'
  | 'Pending Verification'
  | 'Clarification Required'
  | 'Verified'
  | 'Assigned'
  | 'Accepted'
  | 'Inspection Started'
  | 'Repair In Progress'
  | 'Waiting for Materials'
  | 'Completion Submitted'
  | 'Rework Required'
  | 'Resolved'
  | 'Rejected'
  | 'Duplicate Linked';

export const COMPLAINT_STATUSES: readonly ComplaintStatus[] = [
  'Submitted',
  'Pending Verification',
  'Clarification Required',
  'Verified',
  'Assigned',
  'Accepted',
  'Inspection Started',
  'Repair In Progress',
  'Waiting for Materials',
  'Completion Submitted',
  'Rework Required',
  'Resolved',
  'Rejected',
  'Duplicate Linked',
] as const;

export const WORKER_ALLOWED_STATUSES: readonly ComplaintStatus[] = [
  'Accepted',
  'Inspection Started',
  'Repair In Progress',
  'Waiting for Materials',
  'Completion Submitted',
] as const;

export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ReportingMethod =
  | 'WEB'
  | 'MOBILE'
  | 'VOLUNTEER_ASSISTED'
  | 'IVR'
  | 'OFFICE_DESK';

export type MediaType = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';

export type AssignmentStatus =
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'COMPLETED_SUBMITTED'
  | 'CANCELLED';

export type NotificationType =
  | 'COMPLAINT_SUBMITTED'
  | 'VERIFICATION_UPDATE'
  | 'ASSIGNMENT_CREATED'
  | 'ASSIGNMENT_UPDATE'
  | 'REPAIR_PROGRESS'
  | 'COMPLETION_SUBMITTED'
  | 'RESOLUTION_APPROVED'
  | 'CLARIFICATION_REQUESTED'
  | 'SCHEDULE_UPDATE'
  | 'SYSTEM_ALERT';

export type InfrastructureType =
  | 'OVERHEAD_TANK'
  | 'HANDPUMP'
  | 'BOREWELL'
  | 'DISTRIBUTION_POINT'
  | 'TREATMENT_FACILITY'
  | 'PIPELINE';

export type InfrastructureStatus =
  | 'FUNCTIONAL'
  | 'NON_FUNCTIONAL'
  | 'UNDER_MAINTENANCE'
  | 'UNKNOWN';

export type VolunteerAvailabilityStatus =
  | 'AVAILABLE'
  | 'BUSY'
  | 'UNAVAILABLE'
  | 'ON_LEAVE';

export type OutreachActivityStatus =
  | 'PLANNED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED';

export type SettingScopeType = 'GLOBAL' | 'GRAM_PANCHAYAT' | 'VILLAGE';

export type SettingCategory =
  | 'GENERAL'
  | 'PANCHAYAT'
  | 'COMPLAINTS'
  | 'NOTIFICATIONS'
  | 'LANGUAGE'
  | 'MAP'
  | 'OPERATIONAL';

export interface Database {
  public: {
    Tables: {
      states: {
        Row: {
          id: string;
          state_name: string;
          state_code: string | null;
          status: 'ACTIVE' | 'INACTIVE';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          state_name: string;
          state_code?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Update: {
          state_name?: string;
          state_code?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Relationships: [];
      };
      districts: {
        Row: {
          id: string;
          state_id: string;
          district_name: string;
          district_code: string | null;
          status: 'ACTIVE' | 'INACTIVE';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          state_id: string;
          district_name: string;
          district_code?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Update: {
          state_id?: string;
          district_name?: string;
          district_code?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Relationships: [];
      };
      mandals: {
        Row: {
          id: string;
          district_id: string;
          mandal_name: string;
          mandal_code: string | null;
          status: 'ACTIVE' | 'INACTIVE';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          district_id: string;
          mandal_name: string;
          mandal_code?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Update: {
          district_id?: string;
          mandal_name?: string;
          mandal_code?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Relationships: [];
      };
      gram_panchayats: {
        Row: {
          id: string;
          mandal_id: string;
          panchayat_name: string;
          panchayat_code: string | null;
          status: 'ACTIVE' | 'INACTIVE';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          mandal_id: string;
          panchayat_name: string;
          panchayat_code?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Update: {
          mandal_id?: string;
          panchayat_name?: string;
          panchayat_code?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Relationships: [];
      };
      wards: {
        Row: {
          id: string;
          village_id: string;
          ward_number: string;
          ward_name: string | null;
          status: 'ACTIVE' | 'INACTIVE';
          latitude?: number | null;
          longitude?: number | null;
          boundary_geojson?: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          village_id: string;
          ward_number: string;
          ward_name?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
          latitude?: number | null;
          longitude?: number | null;
          boundary_geojson?: Json | null;
        };
        Update: {
          village_id?: string;
          ward_number?: string;
          ward_name?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
          latitude?: number | null;
          longitude?: number | null;
          boundary_geojson?: Json | null;
        };
        Relationships: [];
      };
      villages: {
        Row: {
          id: string;
          village_name: string;
          mandal: string;
          district: string;
          state: string;
          pincode: string;
          created_at: string;
          updated_at: string;
          mandal_id?: string | null;
          gram_panchayat_id?: string | null;
          status?: 'ACTIVE' | 'INACTIVE' | null;
          habitation_type?: 'VILLAGE' | 'HABITATION' | 'LOCAL_AREA' | null;
          latitude?: number | null;
          longitude?: number | null;
        };
        Insert: {
          id?: string;
          village_name: string;
          mandal: string;
          district: string;
          state?: string;
          pincode: string;
          created_at?: string;
          updated_at?: string;
          mandal_id?: string | null;
          gram_panchayat_id?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
          habitation_type?: 'VILLAGE' | 'HABITATION' | 'LOCAL_AREA';
          latitude?: number | null;
          longitude?: number | null;
        };
        Update: {
          id?: string;
          village_name?: string;
          mandal?: string;
          district?: string;
          state?: string;
          pincode?: string;
          updated_at?: string;
          mandal_id?: string | null;
          gram_panchayat_id?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
          habitation_type?: 'VILLAGE' | 'HABITATION' | 'LOCAL_AREA';
          latitude?: number | null;
          longitude?: number | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          mobile_number: string | null;
          email: string | null;
          role: DbUserRole;
          village_id: string | null;
          ward_id?: string | null;
          account_status: AccountStatus;
          admin_remarks?: string | null;
          last_status_reason?: string | null;
          address?: string | null;
          profile_photo_url?: string | null;
          availability_status?: VolunteerAvailabilityStatus | null;
          availability_reason?: string | null;
          availability_updated_at?: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          mobile_number?: string | null;
          email?: string | null;
          role?: DbUserRole;
          village_id?: string | null;
          ward_id?: string | null;
          account_status?: AccountStatus;
          admin_remarks?: string | null;
          last_status_reason?: string | null;
          address?: string | null;
          profile_photo_url?: string | null;
          availability_status?: VolunteerAvailabilityStatus;
          availability_reason?: string | null;
          availability_updated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          mobile_number?: string | null;
          email?: string | null;
          role?: DbUserRole;
          village_id?: string | null;
          ward_id?: string | null;
          account_status?: AccountStatus;
          admin_remarks?: string | null;
          last_status_reason?: string | null;
          address?: string | null;
          profile_photo_url?: string | null;
          availability_status?: VolunteerAvailabilityStatus;
          availability_reason?: string | null;
          availability_updated_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_village_id_fkey';
            columns: ['village_id'];
            isOneToOne: false;
            referencedRelation: 'villages';
            referencedColumns: ['id'];
          },
        ];
      };
      complaints: {
        Row: {
          id: string;
          complaint_number: string;
          citizen_id: string | null;
          village_id: string;
          complaint_category: string;
          description: string;
          reporting_method: ReportingMethod;
          latitude: number | null;
          longitude: number | null;
          landmark: string | null;
          priority: ComplaintPriority;
          status: ComplaintStatus;
          duplicate_of_complaint_id: string | null;
          submitted_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          complaint_number?: string;
          citizen_id?: string | null;
          village_id: string;
          complaint_category: string;
          description: string;
          reporting_method?: ReportingMethod;
          latitude?: number | null;
          longitude?: number | null;
          landmark?: string | null;
          priority?: ComplaintPriority;
          status?: ComplaintStatus;
          duplicate_of_complaint_id?: string | null;
          submitted_at?: string;
          updated_at?: string;
        };
        Update: {
          complaint_category?: string;
          description?: string;
          reporting_method?: ReportingMethod;
          latitude?: number | null;
          longitude?: number | null;
          landmark?: string | null;
          priority?: ComplaintPriority;
          status?: ComplaintStatus;
          duplicate_of_complaint_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'complaints_citizen_id_fkey';
            columns: ['citizen_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'complaints_village_id_fkey';
            columns: ['village_id'];
            isOneToOne: false;
            referencedRelation: 'villages';
            referencedColumns: ['id'];
          },
        ];
      };
      complaint_media: {
        Row: {
          id: string;
          complaint_id: string;
          media_type: MediaType;
          file_url: string;
          uploaded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          complaint_id: string;
          media_type: MediaType;
          file_url: string;
          uploaded_by: string;
          created_at?: string;
        };
        Update: {
          media_type?: MediaType;
          file_url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'complaint_media_complaint_id_fkey';
            columns: ['complaint_id'];
            isOneToOne: false;
            referencedRelation: 'complaints';
            referencedColumns: ['id'];
          },
        ];
      };
      complaint_status_history: {
        Row: {
          id: string;
          complaint_id: string;
          previous_status: ComplaintStatus | null;
          new_status: ComplaintStatus;
          changed_by: string | null;
          remarks: string | null;
          changed_at: string;
        };
        Insert: {
          id?: string;
          complaint_id: string;
          previous_status?: ComplaintStatus | null;
          new_status: ComplaintStatus;
          changed_by?: string | null;
          remarks?: string | null;
          changed_at?: string;
        };
        Update: {
          remarks?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'complaint_status_history_complaint_id_fkey';
            columns: ['complaint_id'];
            isOneToOne: false;
            referencedRelation: 'complaints';
            referencedColumns: ['id'];
          },
        ];
      };
      worker_assignments: {
        Row: {
          id: string;
          complaint_id: string;
          worker_id: string;
          assigned_by: string;
          assignment_status: AssignmentStatus;
          decline_reason: string | null;
          assigned_at: string;
          accepted_at: string | null;
          declined_at: string | null;
          completed_submitted_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          complaint_id: string;
          worker_id: string;
          assigned_by: string;
          assignment_status?: AssignmentStatus;
          decline_reason?: string | null;
          assigned_at?: string;
          accepted_at?: string | null;
          declined_at?: string | null;
          completed_submitted_at?: string | null;
          updated_at?: string;
        };
        Update: {
          assignment_status?: AssignmentStatus;
          decline_reason?: string | null;
          accepted_at?: string | null;
          declined_at?: string | null;
          completed_submitted_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'worker_assignments_complaint_id_fkey';
            columns: ['complaint_id'];
            isOneToOne: false;
            referencedRelation: 'complaints';
            referencedColumns: ['id'];
          },
        ];
      };
      water_supply_schedules: {
        Row: {
          id: string;
          village_id: string;
          supply_area: string;
          supply_day: string;
          start_time: string;
          end_time: string;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
          gram_panchayat?: string | null;
          habitation_ward?: string | null;
          water_source?: string | null;
          frequency?: 'DAILY' | 'SELECTED_WEEKDAYS' | 'SPECIFIC_DATES' | 'TEMPORARY' | null;
          effective_start_date?: string | null;
          effective_end_date?: string | null;
          specific_dates?: string[] | null;
          instructions?: string | null;
          status?: 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED' | null;
          created_by?: string | null;
          published_at?: string | null;
          version_number?: number | null;
          change_reason?: string | null;
        };
        Insert: {
          id?: string;
          village_id: string;
          supply_area: string;
          supply_day: string;
          start_time: string;
          end_time: string;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
          gram_panchayat?: string | null;
          habitation_ward?: string | null;
          water_source?: string | null;
          frequency?: 'DAILY' | 'SELECTED_WEEKDAYS' | 'SPECIFIC_DATES' | 'TEMPORARY';
          effective_start_date?: string;
          effective_end_date?: string | null;
          specific_dates?: string[] | null;
          instructions?: string | null;
          status?: 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
          created_by?: string | null;
          published_at?: string | null;
          version_number?: number;
          change_reason?: string | null;
        };
        Update: {
          village_id?: string;
          supply_area?: string;
          supply_day?: string;
          start_time?: string;
          end_time?: string;
          updated_by?: string | null;
          updated_at?: string;
          gram_panchayat?: string | null;
          habitation_ward?: string | null;
          water_source?: string | null;
          frequency?: 'DAILY' | 'SELECTED_WEEKDAYS' | 'SPECIFIC_DATES' | 'TEMPORARY';
          effective_start_date?: string;
          effective_end_date?: string | null;
          specific_dates?: string[] | null;
          instructions?: string | null;
          status?: 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
          change_reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'water_supply_schedules_village_id_fkey';
            columns: ['village_id'];
            isOneToOne: false;
            referencedRelation: 'villages';
            referencedColumns: ['id'];
          },
        ];
      };
      water_supply_schedule_versions: {
        Row: {
          id: string;
          schedule_id: string;
          version_number: number;
          village_id: string;
          snapshot: Json;
          change_type:
            | 'CREATED'
            | 'UPDATED'
            | 'ACTIVATED'
            | 'SUSPENDED'
            | 'CANCELLED'
            | 'RESTORED';
          change_reason: string | null;
          changed_by: string | null;
          created_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: 'water_supply_schedule_versions_schedule_id_fkey';
            columns: ['schedule_id'];
            isOneToOne: false;
            referencedRelation: 'water_supply_schedules';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          complaint_id: string | null;
          title: string;
          message: string;
          notification_type: NotificationType;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_id: string;
          complaint_id?: string | null;
          title: string;
          message: string;
          notification_type?: NotificationType;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          is_read?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_recipient_id_fkey';
            columns: ['recipient_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          details: Json;
          created_at: string;
          village_id?: string | null;
          actor_role?: string | null;
          actor_type?: 'USER' | 'SYSTEM' | null;
          category?:
            | 'COMPLAINT'
            | 'WORKER'
            | 'VOLUNTEER'
            | 'CITIZEN'
            | 'ADMINISTRATIVE'
            | 'SECURITY'
            | null;
          result?: 'SUCCESS' | 'DENIED' | 'FAILED' | null;
          before_data?: Json | null;
          after_data?: Json | null;
          event_key?: string | null;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      volunteer_assistance: {
        Row: {
          id: string;
          volunteer_id: string;
          citizen_name: string;
          citizen_mobile: string | null;
          complaint_id: string;
          assistance_type: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          volunteer_id: string;
          citizen_name: string;
          citizen_mobile?: string | null;
          complaint_id: string;
          assistance_type: string;
          created_at?: string;
        };
        Update: {
          citizen_name?: string;
          citizen_mobile?: string | null;
          assistance_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'volunteer_assistance_complaint_id_fkey';
            columns: ['complaint_id'];
            isOneToOne: false;
            referencedRelation: 'complaints';
            referencedColumns: ['id'];
          },
        ];
      };
      water_infrastructure: {
        Row: {
          id: string;
          infrastructure_name: string;
          infrastructure_type: InfrastructureType;
          village_id: string;
          ward_id: string | null;
          latitude: number | null;
          longitude: number | null;
          geometry_geojson: Json | null;
          description: string | null;
          operational_status: InfrastructureStatus;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          infrastructure_name: string;
          infrastructure_type: InfrastructureType;
          village_id: string;
          ward_id?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          geometry_geojson?: Json | null;
          description?: string | null;
          operational_status?: InfrastructureStatus;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          infrastructure_name?: string;
          infrastructure_type?: InfrastructureType;
          village_id?: string;
          ward_id?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          geometry_geojson?: Json | null;
          description?: string | null;
          operational_status?: InfrastructureStatus;
        };
        Relationships: [
          {
            foreignKeyName: 'water_infrastructure_village_id_fkey';
            columns: ['village_id'];
            isOneToOne: false;
            referencedRelation: 'villages';
            referencedColumns: ['id'];
          },
        ];
      };
      volunteer_ward_assignments: {
        Row: {
          id: string;
          volunteer_id: string;
          village_id: string;
          ward_id: string;
          assigned_by: string | null;
          status: 'ACTIVE' | 'INACTIVE';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          volunteer_id: string;
          village_id: string;
          ward_id: string;
          assigned_by?: string | null;
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Update: {
          status?: 'ACTIVE' | 'INACTIVE';
        };
        Relationships: [];
      };
      volunteer_availability_history: {
        Row: {
          id: string;
          volunteer_id: string;
          village_id: string | null;
          previous_status: string | null;
          new_status: VolunteerAvailabilityStatus;
          reason: string | null;
          changed_by: string | null;
          created_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      volunteer_outreach_activities: {
        Row: {
          id: string;
          volunteer_id: string;
          village_id: string;
          ward_id: string | null;
          activity_title: string;
          activity_date: string;
          households_contacted: number;
          follow_up_required: boolean;
          follow_up_notes: string | null;
          status: OutreachActivityStatus;
          remarks: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          volunteer_id: string;
          village_id: string;
          ward_id?: string | null;
          activity_title: string;
          activity_date?: string;
          households_contacted?: number;
          follow_up_required?: boolean;
          follow_up_notes?: string | null;
          status?: OutreachActivityStatus;
          remarks?: string | null;
          created_by?: string | null;
        };
        Update: {
          ward_id?: string | null;
          activity_title?: string;
          activity_date?: string;
          households_contacted?: number;
          follow_up_required?: boolean;
          follow_up_notes?: string | null;
          status?: OutreachActivityStatus;
          remarks?: string | null;
        };
        Relationships: [];
      };
      application_settings: {
        Row: {
          id: string;
          scope_type: SettingScopeType;
          gram_panchayat_id: string | null;
          village_id: string | null;
          category: SettingCategory;
          setting_key: string;
          setting_value: Json;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          scope_type: SettingScopeType;
          gram_panchayat_id?: string | null;
          village_id?: string | null;
          category: SettingCategory;
          setting_key: string;
          setting_value: Json;
          updated_by?: string | null;
        };
        Update: {
          setting_value?: Json;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      complaint_categories: {
        Row: {
          id: string;
          category_key: string;
          category_name: string;
          name_te: string | null;
          description: string | null;
          advisory_target_hours: number | null;
          sort_order: number;
          is_active: boolean;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_key: string;
          category_name: string;
          name_te?: string | null;
          description?: string | null;
          advisory_target_hours?: number | null;
          sort_order?: number;
          is_active?: boolean;
          updated_by?: string | null;
        };
        Update: {
          category_name?: string;
          name_te?: string | null;
          description?: string | null;
          advisory_target_hours?: number | null;
          sort_order?: number;
          is_active?: boolean;
          updated_by?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_role: {
        Args: Record<string, never>;
        Returns: DbUserRole | null;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_field_worker: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_village_volunteer: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_worker_assigned_to_complaint: {
        Args: { p_complaint_id: string };
        Returns: boolean;
      };
      is_volunteer_for_complaint: {
        Args: { p_complaint_id: string };
        Returns: boolean;
      };
      is_complaint_owner: {
        Args: { p_complaint_id: string };
        Returns: boolean;
      };
      send_volunteer_announcement: {
        Args: {
          p_recipient_ids: string[] | null;
          p_village_id: string | null;
          p_title: string;
          p_message: string;
        };
        Returns: number;
      };
      admin_gram_panchayat_id: {
        Args: Record<string, never>;
        Returns: string | null;
      };
    };
    Enums: {
      user_role: DbUserRole;
      account_status: AccountStatus;
      complaint_status: ComplaintStatus;
      complaint_priority: ComplaintPriority;
      reporting_method: ReportingMethod;
      media_type: MediaType;
      assignment_status: AssignmentStatus;
      notification_type: NotificationType;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type StateRow = Database['public']['Tables']['states']['Row'];
export type DistrictRow = Database['public']['Tables']['districts']['Row'];
export type MandalRow = Database['public']['Tables']['mandals']['Row'];
export type GramPanchayatRow = Database['public']['Tables']['gram_panchayats']['Row'];
export type WardRow = Database['public']['Tables']['wards']['Row'];
export type VillageRow = Database['public']['Tables']['villages']['Row'];
export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type ComplaintRow = Database['public']['Tables']['complaints']['Row'];
export type ComplaintInsert = Database['public']['Tables']['complaints']['Insert'];
export type ComplaintMediaRow = Database['public']['Tables']['complaint_media']['Row'];
export type ComplaintStatusHistoryRow =
  Database['public']['Tables']['complaint_status_history']['Row'];
export type WorkerAssignmentRow =
  Database['public']['Tables']['worker_assignments']['Row'];
export type WaterSupplyScheduleRow =
  Database['public']['Tables']['water_supply_schedules']['Row'];
export type NotificationRow = Database['public']['Tables']['notifications']['Row'];
export type AuditLogRow = Database['public']['Tables']['audit_logs']['Row'];
export type VolunteerAssistanceRow =
  Database['public']['Tables']['volunteer_assistance']['Row'];
export type WaterInfrastructureRow =
  Database['public']['Tables']['water_infrastructure']['Row'];
export type VolunteerWardAssignmentRow =
  Database['public']['Tables']['volunteer_ward_assignments']['Row'];
export type VolunteerAvailabilityHistoryRow =
  Database['public']['Tables']['volunteer_availability_history']['Row'];
export type VolunteerOutreachActivityRow =
  Database['public']['Tables']['volunteer_outreach_activities']['Row'];
export type ApplicationSettingRow =
  Database['public']['Tables']['application_settings']['Row'];
export type ComplaintCategoryRow =
  Database['public']['Tables']['complaint_categories']['Row'];

export interface ServiceResult<T> {
  data: T | null;
  error: string | null;
  errorCode?: string | null;
  configured: boolean;
}
