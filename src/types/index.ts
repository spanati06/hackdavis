// Generated from Supabase schema
// Run: npm run db:types  to regenerate

export type UserRole = 'volunteer' | 'staff' | 'admin'
export type ItemCategory = 'Clothing' | 'Hygiene' | 'Food' | 'Baby & Kids' | 'Household' | 'Bedding' | 'Shoes' | 'Other'
export type ItemCondition = 'New' | 'Like New' | 'Good' | 'Fair'
export type ItemStatus = 'available' | 'low_stock' | 'out_of_stock' | 'reserved'
export type RecipientType = 'Resident' | 'Walk-in' | 'Partner Org' | 'Staff' | 'Other'
export type UrgencyLevel = 'out_of_stock' | 'urgent' | 'good' | 'overstocked'

export interface Profile {
  id: string
  full_name: string | null
  role: UserRole
  active: boolean
  created_at: string
  updated_at: string
}

export interface InventoryItem {
  id: string
  name: string
  category: ItemCategory
  quantity: number
  condition: ItemCondition
  status: ItemStatus
  storage_location: string
  low_stock_threshold: number
  notes: string | null
  photo_url: string | null
  added_by: string | null
  created_at: string
  updated_at: string
}

export interface InventorySummary extends InventoryItem {
  total_donated: number
  total_distributed: number
  donation_count: number
  distribution_count: number
  added_by_name: string | null
}

export interface Donation {
  id: string
  inventory_item_id: string
  quantity: number
  donor_name: string | null
  donor_contact: string | null
  condition: ItemCondition
  received_by: string | null
  received_date: string
  notes: string | null
  photo_url: string | null
  batch_qr_code: string | null
  created_at: string
  // Joined
  item_name?: string
  item_category?: ItemCategory
}

export interface Distribution {
  id: string
  inventory_item_id: string
  quantity: number
  recipient_type: RecipientType
  notes: string | null
  distributed_by: string | null
  distribution_date: string
  created_at: string
  // Joined
  item_name?: string
  item_category?: ItemCategory
}

export interface CategorySummary {
  category: ItemCategory
  item_types: number
  total_quantity: number
  low_stock_count: number
  out_of_stock_count: number
  min_quantity: number
  max_quantity: number
}

export interface NeedsBoardEntry {
  category: ItemCategory
  total_quantity: number
  urgent_threshold: number
  overstocked_threshold: number
  display_message: string | null
  is_pinned: boolean
  urgency_level: UrgencyLevel
}

export interface NeedsBoardSettings {
  id: string
  category: ItemCategory
  urgent_threshold: number
  overstocked_threshold: number
  display_message: string | null
  is_pinned: boolean
  updated_by: string | null
  updated_at: string
}

export interface ActivityLog {
  id: string
  action: string
  entity_type: string
  entity_id: string | null
  actor_id: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

// Form types (used with react-hook-form)
export interface DonationFormData {
  name: string
  category: ItemCategory
  quantity: number
  condition: ItemCondition
  storage_location: string
  donor_name?: string
  donor_contact?: string
  notes?: string
  photo?: FileList
}

export interface DistributionFormData {
  inventory_item_id: string
  quantity: number
  recipient_type: RecipientType
  notes?: string
}

// API response wrappers
export interface ApiResponse<T> {
  data: T | null
  error: string | null
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  pageSize: number
}

// Task types
export interface Task {
  id: string
  title: string
  description?: string
  priority: 'low' | 'medium' | 'high'
  completed: boolean
  completedBy?: string
  completedAt?: string
  createdAt: string
  dueDate?: string
}

// Visitor types
export type HousingStatus = 'housed' | 'transitional' | 'unhoused' | 'prefer_not_to_say'
export type HealthRating = 1 | 2 | 3 | 4 | 5

export interface Visitor {
  id: string
  visitDate: string
  consentGiven: boolean
  // Optional demographic info
  age?: number
  heightCm?: number
  weightKg?: number
  housingStatus?: HousingStatus
  healthRating?: HealthRating
  hasChildren?: boolean
  numberOfChildren?: number
  needsFollowUp?: boolean
  notes?: string
  // Derived
  bmi?: number
}

/** Guest self check-ins (Wellbeing portal — stored locally on device) */
export interface GuestCheckIn {
  id: string
  at: string
  mood: number // 1–5
  stress: number // 1–5
  housingToday?: HousingStatus | ''
  goalNote?: string
}

export interface GuestWellbeingProfile {
  nickname?: string
  consentAt?: string
}
export interface StockSubcategory {
  id: string
  category: string
  name: string
  quantity: number
  unit?: string
}

// Report data shapes
export interface ReportSummary {
  totalInStock: number
  totalDonated: number
  totalDistributed: number
  totalDonations: number
  totalDistributions: number
  lowStockItems: number
  outOfStockItems: number
  categorySummaries: CategorySummary[]
  recentDonations: Donation[]
  recentDistributions: Distribution[]
  donationsByDay: { date: string; count: number; quantity: number }[]
  distributionsByDay: { date: string; count: number; quantity: number }[]
}
