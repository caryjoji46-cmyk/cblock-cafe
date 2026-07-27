export interface Variant {
  id: string;
  name: string; // e.g. "Hot", "Cold", "Small", "Regular", "Large"
  price: number; // additional price or base variant price
  isDefault?: boolean;
}

export interface Addon {
  id: string;
  name: string; // e.g. "Extra Shot", "Oat Milk", "Whipped Cream"
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  offerPrice?: number;
  category: string;
  subCategory?: string;
  isVeg: boolean;
  isPopular?: boolean;
  isChefSpecial?: boolean;
  isBestSeller?: boolean;
  isFeatured?: boolean;
  isAvailable: boolean;
  image: string;
  images?: string[];
  variants?: Variant[];
  addons?: Addon[];
  calories?: number;
  ingredients?: string[];
  allergens?: string[];
  prepTime?: string;
  offer?: string;
  rating?: number;
  orderIndex?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface RestaurantInfo {
  name: string;
  tagline: string;
  address: string;
  rating: number;
  reviewsCount: number;
  openingHours: string;
  phone: string;
  email?: string;
  gstNumber?: string;
  logo: string;
  heroImage: string;
  bannerMessage?: string;
  currencySymbol?: string;
  taxRatePercent?: number;
}

export interface Category {
  id: string;
  name: string;
  iconName: string; // Lucide icon identifier
  orderIndex?: number;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  selectedVariant?: Variant;
  selectedAddons?: Addon[];
  itemUnitPrice?: number;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg: boolean;
  selectedVariantName?: string;
  selectedAddonsNames?: string[];
}

export type OrderStatus = "pending" | "accepted" | "preparing" | "ready" | "completed" | "cancelled";

export interface Order {
  id: string;
  tableNumber: string;
  phoneNumber: string;
  customerName?: string;
  membersCount: number;
  specialInstructions?: string;
  quickPrefs?: string[];
  items: OrderItem[];
  subtotal?: number;
  tax?: number;
  discount?: number;
  total: number;
  status: OrderStatus;
  timestamp: string;
  paymentMethod?: "cash" | "upi" | "card" | "wallet";
  assignedChef?: string;
  estimatedPrepTimeMinutes?: number;
  readyAt?: string;
  completedAt?: string;
  completedPrepTimeMinutes?: number;
  cancellationReason?: string;
  invoiceNumber?: string;
}

export interface Customer {
  id: string; // Phone number as primary key
  phone: string;
  name: string;
  birthday?: string;
  anniversary?: string;
  favoriteFood?: string;
  totalOrders: number;
  totalSpent: number;
  averageBill: number;
  isVip: boolean;
  isBlacklisted: boolean;
  lastVisit: string;
  visitsCount: number;
  isPhoneVerified?: boolean;
  verifiedNumber?: boolean;
  sessionStartTime?: string;
}

export interface WaiterRequest {
  id: string;
  tableNumber: string;
  customerName?: string;
  requestType: "Call Waiter" | "Need Water" | "Need Spoon" | "Need Tissue" | "Need Bill" | "Need Cleaning" | "Need Baby Chair" | string;
  status: "pending" | "accepted" | "completed" | "dismissed";
  timestamp: string;
}

export type TableType = "Indoor" | "Outdoor" | "Window" | "Private" | "Standard" | "VIP" | "Family" | "Private Cabin";

export interface TableConfig {
  id: string;
  tableNumber: string;
  name: string;
  type: TableType;
  capacity: number;
  status: "available" | "occupied" | "reserved";
  notes?: string;
  qrCodeUrl?: string;
}

export interface Offer {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "percentage" | "flat" | "bogo" | "happy_hour";
  discountValue: number; // percentage or flat amount
  minOrderValue?: number;
  active: boolean;
}

export interface Feedback {
  id: string;
  orderId: string;
  tableNumber: string;
  customerName?: string;
  foodRating: number;
  serviceRating: number;
  cleanlinessRating: number;
  overallRating: number;
  comments: string;
  timestamp: string;
}

export type UserRole = "Owner" | "Admin" | "Manager" | "Chef" | "Waiter" | "Cashier";

export interface RolePermission {
  role: UserRole;
  permissions: string[];
}
