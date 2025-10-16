import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = "https://oyydhfvgtmghvnbkvczr.supabase.co"
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im95eWRoZnZndG1naHZuYmt2Y3pyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc1OTMwMTIsImV4cCI6MjA3MzE2OTAxMn0.fgz_Vl7bZ1rtrttOAQcTlymMgHfhiY2NDo3qEnBT1og"

let supabaseInstance: ReturnType<typeof createClient> | null = null

export const supabase = (() => {
  if (!supabaseInstance) {
    supabaseInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  }
  return supabaseInstance
})()

// Type definitions for database tables
export type Database = {
  public: {
    Tables: {
      announcements: {
        Row: {
          id: string
          title: string
          content: string
          time: string
          author: string
          reads: any
          created_at: string
          updated_at: string
          status: string
          created_by: string | null
          image_url: string | null
        }
        Insert: Omit<Database["public"]["Tables"]["announcements"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["announcements"]["Insert"]>
      }
      profiles: {
        Row: {
          id: string
          email: string
          password: string
          name: string | null
          role: "resident" | "committee" | "vendor"
          phone: string | null
          room: string | null
          created_at: string
          updated_at: string
          unit: string | null
          status: string
        }
        Insert: Omit<Database["public"]["Tables"]["profiles"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>
      }
      votes: {
        Row: {
          id: string
          title: string
          description: string | null
          options: any
          created_at: string
          created_by: string | null
          ends_at: string | null
          status: "active" | "closed"
          author: string
        }
        Insert: Omit<Database["public"]["Tables"]["votes"]["Row"], "id" | "created_at">
        Update: Partial<Database["public"]["Tables"]["votes"]["Insert"]>
      }
      maintenance: {
        Row: {
          id: string
          equipment: string
          item: string
          time: string
          handler: string
          cost: number
          note: string
          status: "open" | "progress" | "closed"
          assignee: string
          logs: any
          created_at: string
          updated_at: string
          description: string | null
          image_url: string | null
          created_by: string | null
          photo_url: string | null
          reported_by: string | null
          type: string | null
          location: string | null
        }
        Insert: Omit<Database["public"]["Tables"]["maintenance"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["maintenance"]["Insert"]>
      }
      packages: {
        Row: {
          id: string
          recipient_name: string
          recipient_room: string
          courier: string
          tracking_number: string | null
          arrived_at: string
          picked_up_at: string | null
          status: string
          notes: string | null
          created_at: string
          updated_at: string
          recipient: string | null
          unit: string | null
        }
        Insert: Omit<Database["public"]["Tables"]["packages"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["packages"]["Insert"]>
      }
      visitors: {
        Row: {
          id: string
          name: string
          room: string
          in: string
          out: string | null
          created_at: string
          updated_at: string
          visitor_name: string | null
          visitor_phone: string | null
          unit: string | null
          purpose: string | null
          visit_date: string | null
          status: string | null
        }
        Insert: Omit<Database["public"]["Tables"]["visitors"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["visitors"]["Insert"]>
      }
      meetings: {
        Row: {
          id: string
          topic: string
          time: string
          location: string
          notes: string
          minutes_url: string
          created_at: string
          updated_at: string
          title: string | null
          description: string | null
          date: string | null
          status: string | null
        }
        Insert: Omit<Database["public"]["Tables"]["meetings"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["meetings"]["Insert"]>
      }
      fees: {
        Row: {
          id: string
          room: string
          amount: number
          due: string
          paid: boolean
          paid_at: string | null
          invoice: string
          note: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["fees"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["fees"]["Insert"]>
      }
      finances: {
        Row: {
          id: string
          type: string
          category: string
          description: string
          amount: number
          date: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["finances"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["finances"]["Insert"]>
      }
      emergencies: {
        Row: {
          id: string
          type: string
          time: string
          note: string
          by: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["emergencies"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["emergencies"]["Insert"]>
      }
    }
  }
}
