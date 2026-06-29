import type {
  CartItem,
  ChannelBreakdown,
  DeliveryZone,
  MetricSnapshot,
  Order,
  Product,
  SalesPoint,
  StreamMessage,
} from "./types";

// ---------------------------------------------------------------------------
// Normalization helpers
// ---------------------------------------------------------------------------
// Seed records are written as compact literals without the audit fields
// (userId, isActive, createdAt, deliveryZone, shippingFee). The wrappers
// below attach those so the exported arrays match the domain schema.

const SEED_USER_ID = "u_merchant_demo";
const SHIPPING_FEE: Record<DeliveryZone, number> = {
  "Inside Dhaka": 60,
  "Outside Dhaka": 120,
  Remote: 150,
};

function inferZone(text: string): DeliveryZone {
  const t = text.toLowerCase();
  if (
    t.includes("uttara") ||
    t.includes("dhanmondi") ||
    t.includes("gulshan") ||
    t.includes("mirpur") ||
    t.includes("mohammadpur") ||
    t.includes("banani") ||
    t.includes("bashundhara") ||
    t.includes("lalmatia") ||
    t.includes("dhaka")
  ) {
    return "Inside Dhaka";
  }
  if (
    t.includes("chittagong") ||
    t.includes("sylhet") ||
    t.includes("khulna") ||
    t.includes("rajshahi") ||
    t.includes("barisal") ||
    t.includes("rangpur") ||
    t.includes("comilla") ||
    t.includes("gazipur") ||
    t.includes("narayanganj")
  ) {
    return "Outside Dhaka";
  }
  return "Remote";
}

type ProductSeed = Omit<Product, "userId" | "isActive" | "createdAt" | "updatedAt">;
type OrderSeed = Omit<Order, "userId" | "deliveryZone" | "shippingFee" | "updatedAt">;
type StreamSeed = Omit<StreamMessage, "userId">;

function hydrateProducts(seeds: ProductSeed[]): Product[] {
  const now = new Date().toISOString();
  return seeds.map((p) => ({ ...p, userId: SEED_USER_ID, isActive: true, createdAt: now, updatedAt: now }));
}

function hydrateOrders(seeds: OrderSeed[]): Order[] {
  return seeds.map((o) => {
    const zone = inferZone(o.deliveryAddress);
    return {
      ...o,
      userId: SEED_USER_ID,
      deliveryZone: zone,
      shippingFee: SHIPPING_FEE[zone],
      updatedAt: o.createdAt,
    };
  });
}

function hydrateStream(seeds: StreamSeed[]): StreamMessage[] {
  return seeds.map((m) => ({ ...m, userId: SEED_USER_ID }));
}

// ---------------------------------------------------------------------------
// Seeds
// ---------------------------------------------------------------------------

const PRODUCT_SEEDS: ProductSeed[] = [
  {
    id: "prd-001",
    name: "Premium Cotton Three-Piece",
    sku: "A1",
    stock: 42,
    price: 1450,
    liveKeywords: ["A1", "three piece", "three-piece", "cotton"],
    imageUrl: "/products/a1.jpg",
    category: "Apparel",
  },
  {
    id: "prd-002",
    name: "Georgette Saree (XL2 Edition)",
    sku: "XL2",
    stock: 18,
    price: 2300,
    liveKeywords: ["XL2", "saree", "georgette", "blue", "red"],
    imageUrl: "/products/xl2.jpg",
    category: "Apparel",
  },
  {
    id: "prd-003",
    name: "Embroidered Kurthi Set",
    sku: "K7",
    stock: 7,
    price: 980,
    liveKeywords: ["K7", "kurthi", "embroidery"],
    imageUrl: "/products/k7.jpg",
    category: "Apparel",
  },
  {
    id: "prd-004",
    name: "Designer Lehenga (M1 Drop)",
    sku: "M1",
    stock: 3,
    price: 4200,
    liveKeywords: ["M1", "lehenga", "size M", "size m"],
    imageUrl: "/products/m1.jpg",
    category: "Apparel",
  },
  {
    id: "prd-005",
    name: "Linen Two-Piece (T9)",
    sku: "T9",
    stock: 25,
    price: 1750,
    liveKeywords: ["T9", "linen", "two piece"],
    imageUrl: "/products/t9.jpg",
    category: "Apparel",
  },
];

const ORDER_SEEDS: OrderSeed[] = [
  {
    id: "ord-001",
    customerName: "Nusrat Jahan",
    customerPhone: "01712345678",
    deliveryAddress: "House 12, Road 5, Dhanmondi, Dhaka",
    items: [
      { productId: "prd-001", sku: "A1", name: "Premium Cotton Three-Piece", quantity: 1, unitPrice: 1450 },
    ],
    totalAmount: 1450,
    paymentMethod: "bKash",
    paymentStatus: "Paid",
    bkashTrxId: "BKASH9283KLA",
    courierPartner: "Pathao",
    courierTrackingId: "PT-72819402",
    orderStatus: "Processing",
    channel: "Facebook Live",
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
  },
  {
    id: "ord-002",
    customerName: "Arifur Rahman",
    customerPhone: "01987654321",
    deliveryAddress: "Miasheb Bari, Nasirabad, Chittagong",
    items: [
      { productId: "prd-002", sku: "XL2", name: "Georgette Saree (XL2 Edition)", quantity: 1, unitPrice: 2300 },
    ],
    totalAmount: 2300,
    paymentMethod: "Cash on Delivery",
    paymentStatus: "Pending Verification",
    courierPartner: "Steadfast",
    orderStatus: "New",
    channel: "WhatsApp",
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: "ord-003",
    customerName: "Sumaiya Akter",
    customerPhone: "01511223344",
    deliveryAddress: "Flat 3B, Bashundhara R/A, Dhaka",
    items: [
      { productId: "prd-004", sku: "M1", name: "Designer Lehenga (M1 Drop)", quantity: 1, unitPrice: 4200 },
    ],
    totalAmount: 4200,
    paymentMethod: "bKash",
    paymentStatus: "Paid",
    bkashTrxId: "BKASH3382KLP",
    courierPartner: "Pathao",
    orderStatus: "Ready to Ship",
    channel: "Messenger",
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
  },
  {
    id: "ord-004",
    customerName: "Imran Hossain",
    customerPhone: "01855667788",
    deliveryAddress: "Holding 44, Ward 3, Sylhet Sadar",
    items: [
      { productId: "prd-003", sku: "K7", name: "Embroidered Kurthi Set", quantity: 2, unitPrice: 980 },
    ],
    totalAmount: 1960,
    paymentMethod: "Nagad",
    paymentStatus: "Pending Verification",
    bkashTrxId: "NGD72819KL",
    orderStatus: "New",
    channel: "Facebook Live",
    createdAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
  },
  {
    id: "ord-005",
    customerName: "Tania Islam",
    customerPhone: "01633445566",
    deliveryAddress: "House 7, Block C, Banani, Dhaka",
    items: [
      { productId: "prd-005", sku: "T9", name: "Linen Two-Piece (T9)", quantity: 1, unitPrice: 1750 },
    ],
    totalAmount: 1810,
    paymentMethod: "Cash on Delivery",
    paymentStatus: "Paid",
    courierPartner: "Pathao",
    courierTrackingId: "PT-33820194",
    orderStatus: "In Transit",
    channel: "WhatsApp",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
  },
  {
    id: "ord-006",
    customerName: "Rifat Ahmed",
    customerPhone: "01900223344",
    deliveryAddress: "Bhai Bhai Store, Agrabad, Chittagong",
    items: [
      { productId: "prd-001", sku: "A1", name: "Premium Cotton Three-Piece", quantity: 3, unitPrice: 1450 },
    ],
    totalAmount: 4350,
    paymentMethod: "bKash",
    paymentStatus: "Paid",
    bkashTrxId: "BKASH1029AC",
    courierPartner: "Steadfast",
    orderStatus: "Delivered",
    channel: "Facebook Live",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
  },
  {
    id: "ord-007",
    customerName: "Mehnaz Karim",
    customerPhone: "01777889900",
    deliveryAddress: "Apt 5A, Lalmatia, Dhaka",
    items: [
      { productId: "prd-002", sku: "XL2", name: "Georgette Saree (XL2 Edition)", quantity: 1, unitPrice: 2300 },
    ],
    totalAmount: 2300,
    paymentMethod: "Cash on Delivery",
    paymentStatus: "Failed",
    orderStatus: "Cancelled",
    channel: "Messenger",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 50).toISOString(),
  },
];

const STREAM_SEEDS: StreamSeed[] = [
  {
    id: "sm-1",
    senderName: "Anika Rahman",
    platformUid: "fb_1k2j3h4g",
    messageText: "A1 size M hobe?",
    detectedIntent: "Inquiry",
    aiSuggestedReply: "জি, A1 সাইজ M আছে। দাম ১,৪৫০ টাকা। ফ্রি ডেলিভারি ঢাকায়। ✨",
    processed: false,
    receivedAt: new Date(Date.now() - 1000 * 30).toISOString(),
    channel: "Facebook Live",
    sentiment: "positive",
  },
  {
    id: "sm-2",
    senderName: "Tanvir Islam",
    platformUid: "fb_h4g3f2d1",
    messageText: "A1 code blue color ta order korbo, phone 01711223344",
    detectedIntent: "Order Request",
    aiSuggestedReply: "অর্ডার নিশ্চিত হয়েছে! নাম + পূর্ণ ঠিকানা + বিকাশ নম্বর পাঠান, আমরা কনফার্ম করে দিচ্ছি 🙏",
    processed: false,
    receivedAt: new Date(Date.now() - 1000 * 55).toISOString(),
    channel: "Facebook Live",
    matchedProductSku: "A1",
    sentiment: "positive",
  },
  {
    id: "sm-3",
    senderName: "Farzana Bobby",
    platformUid: "fb_9s8d7f6g",
    messageText: "Price koto bhae? Inbox paen na",
    detectedIntent: "Price Inquiry",
    aiSuggestedReply: "আপনার ইনবক্সে দেখুন প্লিজ ❤️ আজ রাতে লাইভ স্পেশাল ১৫% ডিসকাউন্ট!",
    processed: true,
    receivedAt: new Date(Date.now() - 1000 * 80).toISOString(),
    channel: "Facebook Live",
    sentiment: "neutral",
  },
  {
    id: "sm-4",
    senderName: "Siam Ahmed",
    platformUid: "fb_2w3e4r5t",
    messageText: "bKash korsi TrxID: BKASH9283KLA",
    detectedIntent: "Payment Inquiry",
    aiSuggestedReply: "পেমেন্ট পেয়েছি ✅ ১,৪৫০ টাকা ভেরিফাইড। অর্ডার শিপমেন্টের জন্য প্রস্তুত।",
    processed: false,
    receivedAt: new Date(Date.now() - 1000 * 110).toISOString(),
    channel: "Facebook Live",
    sentiment: "positive",
  },
  {
    id: "sm-5",
    senderName: "Mim Akter",
    platformUid: "wa_a1b2c3d4",
    messageText: "delivery charge koto dhakar baire?",
    detectedIntent: "Shipping Inquiry",
    aiSuggestedReply: "ঢাকার ভিতর ৬০ টাকা, ঢাকার বাইরে ১২০ টাকা 🚚",
    processed: true,
    receivedAt: new Date(Date.now() - 1000 * 145).toISOString(),
    channel: "WhatsApp",
    sentiment: "neutral",
  },
];

export const PRODUCTS: Product[] = hydrateProducts(PRODUCT_SEEDS);
export const SEED_ORDERS: Order[] = hydrateOrders(ORDER_SEEDS);
export const SEED_STREAM: StreamMessage[] = hydrateStream(STREAM_SEEDS);

export const METRICS: MetricSnapshot = {
  todaySales: 34500,
  yesterdaySales: 28900,
  conversionRate: 6.8,
  activeLiveViewers: 342,
  pendingOrders: 14,
  pendingDeliverySyncs: 6,
  automatedRepliesSent: 189,
  totalCustomers: 1284,
};

export const HOURLY_SALES: SalesPoint[] = Array.from({ length: 12 }, (_, i) => {
  const hour = (i + 9) % 24;
  const label = `${hour.toString().padStart(2, "0")}:00`;
  // Spikes around prime-time evening (19-22) when most FB Lives run
  const peak = hour >= 19 && hour <= 22 ? 1.0 : 0.45;
  const base = 1800 + Math.sin(i / 1.7) * 600 + i * 220;
  const orders = Math.round(8 + Math.sin(i / 1.3) * 4 + i * 0.8);
  return { hour: label, sales: Math.round(base * peak), orders };
});

export const CHANNEL_BREAKDOWN: ChannelBreakdown[] = [
  { channel: "Facebook Live", value: 62, share: 62 },
  { channel: "WhatsApp", value: 22, share: 22 },
  { channel: "Messenger", value: 11, share: 11 },
  { channel: "Instagram", value: 5, share: 5 },
];

export const INITIAL_CART: CartItem[] = [
  {
    productId: "prd-001",
    sku: "A1",
    name: "Premium Cotton Three-Piece",
    quantity: 1,
    unitPrice: 1450,
    addedAt: new Date().toISOString(),
    sourceMessageId: "sm-2",
  },
];

/** Mark sample message pool used by the live comment simulator. */
export const COMMENT_POOL: Pick<
  StreamMessage,
  "senderName" | "messageText" | "detectedIntent" | "channel" | "matchedProductSku"
>[] = [
  { senderName: "Rakib Hasan", messageText: "A1 er color blue ase?", detectedIntent: "Inquiry", channel: "Facebook Live" },
  { senderName: "Sumaiya R.", messageText: "XL2 bKash pathacchi ekhon", detectedIntent: "Payment Inquiry", channel: "Facebook Live" },
  { senderName: "Tareq Aziz", messageText: "M1 size M ekta confirm", detectedIntent: "Order Request", channel: "Messenger" },
  { senderName: "Lamia Chowdhury", messageText: "Sylhet delivery nibe?", detectedIntent: "Shipping Inquiry", channel: "WhatsApp" },
  { senderName: "Faisal Karim", messageText: "K7 ar K8 er moddhe difference ki?", detectedIntent: "Inquiry", channel: "Facebook Live" },
  { senderName: "Nazia Tabassum", messageText: "A1 er 2 ta lagbe, address pore dibo", detectedIntent: "Order Request", channel: "Facebook Live" },
  { senderName: "Hridoy Khan", messageText: "Live ta koto shokale?", detectedIntent: "Greeting", channel: "Facebook Live" },
  { senderName: "Mahmuda Sultana", messageText: "bKash number den bhai", detectedIntent: "Payment Inquiry", channel: "Messenger" },
  { senderName: "Sabbir Ahmed", messageText: "Pathao te koto din lagbe?", detectedIntent: "Shipping Inquiry", channel: "WhatsApp" },
  { senderName: "Anika Tabassum", messageText: "A1 = 1450 confirm?", detectedIntent: "Price Inquiry", channel: "Facebook Live" },
];
