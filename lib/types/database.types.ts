export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole = 'student' | 'teacher' | 'admin';
export type SubmissionStatus = 'draft' | 'submitted' | 'graded' | 'late';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          name: string;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          name: string;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
      };
      classes: {
        Row: {
          id: string;
          title: string;
          code: string;
          description: string | null;
          teacher_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          code: string;
          description?: string | null;
          teacher_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          code?: string;
          description?: string | null;
          teacher_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      class_members: {
        Row: {
          id: string;
          class_id: string;
          user_id: string;
          role_in_class: UserRole;
          joined_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          user_id: string;
          role_in_class: UserRole;
          joined_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          user_id?: string;
          role_in_class?: UserRole;
          joined_at?: string;
        };
      };
      assignments: {
        Row: {
          id: string;
          class_id: string;
          title: string;
          description: string;
          due_at: string;
          created_by: string;
          attachments: Json | null;
          max_score: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          title: string;
          description: string;
          due_at: string;
          created_by: string;
          attachments?: Json | null;
          max_score?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          title?: string;
          description?: string;
          due_at?: string;
          created_by?: string;
          attachments?: Json | null;
          max_score?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      submissions: {
        Row: {
          id: string;
          assignment_id: string;
          student_id: string;
          link_url: string | null;
          files: Json | null;
          submitted_at: string | null;
          status: SubmissionStatus;
          is_late: boolean;
          score: number | null;
          feedback: string | null;
          graded_at: string | null;
          graded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          assignment_id: string;
          student_id: string;
          link_url?: string | null;
          files?: Json | null;
          submitted_at?: string | null;
          status?: SubmissionStatus;
          is_late?: boolean;
          score?: number | null;
          feedback?: string | null;
          graded_at?: string | null;
          graded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          assignment_id?: string;
          student_id?: string;
          link_url?: string | null;
          files?: Json | null;
          submitted_at?: string | null;
          status?: SubmissionStatus;
          is_late?: boolean;
          score?: number | null;
          feedback?: string | null;
          graded_at?: string | null;
          graded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      comments: {
        Row: {
          id: string;
          submission_id: string;
          author_id: string;
          text: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          submission_id: string;
          author_id: string;
          text: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          submission_id?: string;
          author_id?: string;
          text?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}
