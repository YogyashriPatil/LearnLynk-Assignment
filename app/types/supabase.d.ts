// Minimal supabase types placeholder (optional)
export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      leads: { Row: any; Insert: any; Update: any };
      applications: { Row: any; Insert: any; Update: any };
      tasks: { Row: any; Insert: any; Update: any };
    }
  }
}
