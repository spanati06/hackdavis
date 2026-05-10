import type { ItemCategory, ItemCondition, RecipientType } from '@/types'

export const CATEGORIES: ItemCategory[] = [
  'Clothing', 'Hygiene', 'Food', 'Baby & Kids',
  'Household', 'Bedding', 'Shoes', 'Other',
]

export const CONDITIONS: ItemCondition[] = ['New', 'Like New', 'Good', 'Fair']

export const RECIPIENT_TYPES: RecipientType[] = [
  'Resident', 'Walk-in', 'Partner Org', 'Staff', 'Other',
]

export const CATEGORY_CONFIG: Record<ItemCategory, {
  icon: string
  color: string        // Tailwind bg class
  textColor: string    // Tailwind text class
  borderColor: string  // Tailwind border class
}> = {
  'Clothing':    { icon: '👕', color: 'bg-rose-50',   textColor: 'text-rose-700',   borderColor: 'border-rose-200'  },
  'Hygiene':     { icon: '🧴', color: 'bg-sage-50',   textColor: 'text-sage-700',   borderColor: 'border-sage-200'  },
  'Food':        { icon: '🥫', color: 'bg-amber-50',  textColor: 'text-amber-700',  borderColor: 'border-amber-200' },
  'Baby & Kids': { icon: '🍼', color: 'bg-pink-50',   textColor: 'text-pink-700',   borderColor: 'border-pink-200'  },
  'Household':   { icon: '🏠', color: 'bg-violet-50', textColor: 'text-violet-700', borderColor: 'border-violet-200'},
  'Bedding':     { icon: '🛏', color: 'bg-blue-50',   textColor: 'text-blue-700',   borderColor: 'border-blue-200'  },
  'Shoes':       { icon: '👟', color: 'bg-orange-50', textColor: 'text-orange-700', borderColor: 'border-orange-200'},
  'Other':       { icon: '📦', color: 'bg-warm-100',  textColor: 'text-warm-700',   borderColor: 'border-warm-200'  },
}

export const STATUS_CONFIG = {
  available:    { label: 'Available',    color: 'bg-sage-100 text-sage-700'   },
  low_stock:    { label: 'Low Stock',    color: 'bg-amber-100 text-amber-700' },
  out_of_stock: { label: 'Out of Stock', color: 'bg-rose-100 text-rose-700'   },
  reserved:     { label: 'Reserved',     color: 'bg-blue-100 text-blue-700'   },
}

export const URGENCY_CONFIG = {
  out_of_stock: { label: 'Out of Stock', bg: 'bg-red-50',    border: 'border-red-200',    text: 'text-red-700',    badge: 'bg-red-100 text-red-700'    },
  urgent:       { label: 'Needed',       bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-700',  badge: 'bg-amber-100 text-amber-700' },
  good:         { label: 'Well Stocked', bg: 'bg-sage-50',   border: 'border-sage-200',   text: 'text-sage-700',   badge: 'bg-sage-100 text-sage-700'   },
  overstocked:  { label: 'Overstocked',  bg: 'bg-warm-100',  border: 'border-warm-200',   text: 'text-warm-600',   badge: 'bg-warm-200 text-warm-700'   },
}

export const LOW_STOCK_THRESHOLD = 5  // global default

// Stock page subcategory definitions
export type SubcategoryGroup = {
  groupLabel: string
  items: string[]
}

export const CATEGORY_SUBCATEGORIES: Record<string, SubcategoryGroup[]> = {
  'Clothing': [
    {
      groupLabel: 'Adult Sizes',
      items: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
    },
    {
      groupLabel: "Kids Sizes",
      items: ['0-3M', '3-6M', '6-12M', '12-18M', '2T', '3T', '4T', '5T', '6/7', '8/10', '12/14'],
    },
  ],
  'Baby & Kids': [
    {
      groupLabel: 'Diapers',
      items: ['Newborn', 'Size 1', 'Size 2', 'Size 3', 'Size 4', 'Size 5', 'Size 6'],
    },
    {
      groupLabel: 'Supplies',
      items: ['Formula', 'Baby Food', 'Wipes', 'Bottles', 'Pacifiers'],
    },
    {
      groupLabel: 'Gear',
      items: ['Stroller', 'Car Seat', 'High Chair', 'Baby Monitor', 'Other'],
    },
  ],
  'Household': [
    {
      groupLabel: 'Kitchen',
      items: ['Dishes & Cookware', 'Utensils', 'Cups & Mugs', 'Small Appliances'],
    },
    {
      groupLabel: 'Cleaning',
      items: ['Cleaning Supplies', 'Laundry Supplies', 'Paper Products'],
    },
    {
      groupLabel: 'Furniture & Decor',
      items: ['Chairs', 'Tables', 'Lamps', 'Rugs', 'Storage', 'Other'],
    },
  ],
  'Hygiene': [
    {
      groupLabel: 'Personal Care',
      items: ['Shampoo/Conditioner', 'Body Wash/Soap', 'Toothbrush', 'Toothpaste', 'Deodorant'],
    },
    {
      groupLabel: 'Feminine Care',
      items: ['Pads', 'Tampons', 'Menstrual Cups', 'Liners'],
    },
    {
      groupLabel: 'Other',
      items: ['Razors', 'Lotion', 'Sunscreen', 'Other'],
    },
  ],
  'Food': [
    {
      groupLabel: 'Pantry',
      items: ['Canned Goods', 'Dry/Packaged Foods', 'Rice & Grains', 'Pasta', 'Cooking Oils'],
    },
    {
      groupLabel: 'Snacks & Beverages',
      items: ['Snacks', 'Juice', 'Water', 'Coffee/Tea'],
    },
    {
      groupLabel: 'Fresh',
      items: ['Bread', 'Produce', 'Dairy', 'Eggs', 'Meat'],
    },
  ],
  'Bedding': [
    {
      groupLabel: 'Bed Sizes',
      items: ['Twin', 'Full', 'Queen', 'King'],
    },
    {
      groupLabel: 'Types',
      items: ['Pillows', 'Blankets', 'Sheets', 'Comforters', 'Mattress Pads'],
    },
  ],
  'Shoes': [
    {
      groupLabel: "Women's",
      items: ['Size 5', 'Size 6', 'Size 7', 'Size 8', 'Size 9', 'Size 10', 'Size 11'],
    },
    {
      groupLabel: "Men's",
      items: ['Size 7', 'Size 8', 'Size 9', 'Size 10', 'Size 11', 'Size 12', 'Size 13'],
    },
    {
      groupLabel: "Kids'",
      items: ['Toddler (4-10)', 'Little Kid (10.5-3)', 'Big Kid (3.5-7)'],
    },
  ],
  'Miscellaneous': [
    {
      groupLabel: 'General',
      items: ['Electronics', 'Books & Toys', 'School Supplies', 'Art Supplies', 'Sports & Outdoors', 'Other'],
    },
  ],
  'Other': [
    {
      groupLabel: 'General',
      items: ['Miscellaneous Items', 'Seasonal Items', 'Donated Mixed Items'],
    },
  ],
}

/** Categories for reports & filters — aligned with Stock page */
export const REPORT_CATEGORIES: string[] = [...CATEGORIES, 'Miscellaneous']

/** Alias — same list used on Stock page category accordion */
export const STOCK_PAGE_CATEGORIES = REPORT_CATEGORIES

export function getCategoryChipClasses(cat: string): {
  icon: string
  bg: string
  text: string
  border: string
} {
  const base = CATEGORY_CONFIG[cat as ItemCategory]
  if (base) {
    return { icon: base.icon, bg: base.color, text: base.textColor, border: base.borderColor }
  }
  if (cat === 'Miscellaneous') {
    return { icon: '🗂️', bg: 'bg-stone-50', text: 'text-stone-700', border: 'border-stone-200' }
  }
  return { icon: '📦', bg: 'bg-warm-100', text: 'text-warm-700', border: 'border-warm-200' }
}

export const STORAGE_LOCATIONS = [
  'Room A - Rack 1', 'Room A - Rack 2',
  'Storage Room B',  'Hygiene Cabinet',
  'Food Pantry - Shelf 1', 'Food Pantry - Shelf 2',
  'Baby Supply Room', 'Front Closet', 'Other',
]
