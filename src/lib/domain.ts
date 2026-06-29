/**
 * Domain enums and shared type aliases that mirror the CHECK constraints in
 * `database_schema.sql`. The frontend code never talks to the DB directly —
 * it goes through the repository layer in `src/lib/repositories/*`, which
 * returns these typed objects.
 */

export type Locale = "en" | "bn";
export type ThemeMode = "light" | "dark" | "system";

export type OrderStatus =
  | "New"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Pending Verification"
  | "Ready to Ship"
  | "In Transit";

export type PaymentMethod = "bKash" | "Nagad" | "Cash on Delivery" | "Rocket" | "Bank";
export type PaymentStatus = "Pending Verification" | "Paid" | "Failed" | "Refunded";
export type CourierPartner = "Pathao" | "Steadfast" | "RedX" | "Sundarban" | "SA Poribohon";
export type OrderChannel = "Facebook Live" | "Messenger" | "WhatsApp" | "Instagram" | "Website";
export type DeliveryZone = "Inside Dhaka" | "Outside Dhaka" | "Remote";

export type StreamIntent =
  | "Order Request"
  | "Inquiry"
  | "Greeting"
  | "Price Inquiry"
  | "Shipping Inquiry"
  | "Payment Inquiry"
  | "Order Confirmation"
  | "Complaint";

export type Sentiment = "positive" | "neutral" | "negative";
export type OrderEventActor = "system" | "merchant" | "customer" | "courier";

export interface User {
  id: string;
  shopName: string;
  ownerFullName: string;
  phone: string;
  email?: string;
  languagePreference: Locale;
  timezone: string;
  bkashReceiverNo?: string;
  nagadReceiverNo?: string;
  defaultCourier?: CourierPartner;
  isActive: boolean;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  variant?: string;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryZone: DeliveryZone;
  items: OrderItem[];
  totalAmount: number;
  shippingFee: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  bkashTrxId?: string;
  courierPartner?: CourierPartner;
  courierTrackingId?: string;
  orderStatus: OrderStatus;
  channel: OrderChannel;
  sourceMessageId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  userId: string;
  name: string;
  sku: string;
  category?: string;
  stock: number;
  price: number;
  liveKeywords: string[];
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StreamMessage {
  id: string;
  userId: string;
  channel: OrderChannel;
  platformUid: string;
  senderName: string;
  messageText: string;
  detectedIntent: StreamIntent;
  sentiment?: Sentiment;
  matchedProductSku?: string;
  aiSuggestedReply?: string;
  confidenceScore?: number;
  processed: boolean;
  receivedAt: string;
}

export interface OrderEvent {
  id: string;
  orderId: string;
  actor: OrderEventActor;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface CourierShipment {
  id: string;
  orderId: string;
  partner: CourierPartner;
  consignmentId: string;
  trackingUrl?: string;
  shippingFee: number;
  estimatedDeliveryAt?: string;
  status: "Booked" | "Picked Up" | "In Transit" | "Out for Delivery" | "Delivered" | "Returned" | "Failed";
  bookedAt: string;
  lastSyncedAt?: string;
}

export interface CartItem extends OrderItem {
  addedAt: string;
  sourceMessageId?: string;
}

export interface MetricSnapshot {
  todaySales: number;
  yesterdaySales: number;
  conversionRate: number;
  activeLiveViewers: number;
  pendingOrders: number;
  pendingDeliverySyncs: number;
  automatedRepliesSent: number;
  totalCustomers: number;
}

export interface SalesPoint {
  hour: string;
  sales: number;
  orders: number;
}

export interface ChannelBreakdown {
  channel: OrderChannel;
  value: number;
  share: number;
}
