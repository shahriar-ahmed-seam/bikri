/**
 * Meta Graph API Webhook integration.
 *
 * Real flow:
 *   - Facebook Page is subscribed to the app (feed, comments, messages, live).
 *   - Meta POSTs to /webhooks/facebook with a payload shape like
 *     { entry: [{ changes: [{ field: 'comments', value: { ... } }] }] }
 *   - We verify the X-Hub-Signature-256 HMAC-SHA256 header against our app secret.
 *   - We then enqueue a job to classify the message (NLP / regex), enrich with
 *     product matching, and persist to stream_messages.
 *
 * The mock is a deterministic simulator that:
 *   1. Inherits the COMMENT_POOL seed from mock-data.ts.
 *   2. Streams messages in on a fixed interval.
 *   3. Runs a regex-based intent classifier.
 *   4. Emits them through an EventTarget so React components can subscribe.
 */

import type { OrderChannel, Sentiment, StreamIntent, StreamMessage } from "../domain";
import { newId } from "./result";

export interface MetaWebhookEvent {
  id: string;
  channel: OrderChannel;
  platformUid: string;
  senderName: string;
  messageText: string;
  receivedAt: string;
}

export interface ClassifiedMessage {
  event: MetaWebhookEvent;
  detectedIntent: StreamIntent;
  sentiment: Sentiment;
  confidenceScore: number;
  matchedProductSku?: string;
  aiSuggestedReply: string;
}

const ORDER_REGEX = /\b(nibbo|order|কিনব|কিনতে|nibo|niben|kinbo|অর্ডার)\b/i;
const PRICE_REGEX = /\b(price|daam|দাম|কত|কত টাকা|koto|ভাই)\b/i;
const SHIP_REGEX = /\b(ship|deliver|ডেলিভারি|কবে|kobe|charge)\b/i;
const PAY_REGEX = /\b(bkash|nagad|payment|trx|send\s*korsi|পেমেন্ট|পাঠাই|পাঠিয়)\b/i;
const COMPLAINT_REGEX = /\b(bad|broken|fraud|ঠকা|খারাপ|complain)\b/i;
const GREET_REGEX = /\b(hi|hello|hey|salam|assalamu|আসসালামু|সালাম|নমস্কার)\b/i;
const CONFIRM_REGEX = /\b(confirm|done|hoise|হয়েছে|ok|ঠিক আছে)\b/i;

function classify(text: string): { intent: StreamIntent; sentiment: Sentiment; score: number } {
  if (COMPLAINT_REGEX.test(text))
    return { intent: "Complaint", sentiment: "negative", score: 0.82 };
  if (CONFIRM_REGEX.test(text))
    return { intent: "Order Confirmation", sentiment: "positive", score: 0.88 };
  if (PAY_REGEX.test(text))
    return { intent: "Payment Inquiry", sentiment: "positive", score: 0.84 };
  if (ORDER_REGEX.test(text))
    return { intent: "Order Request", sentiment: "positive", score: 0.9 };
  if (PRICE_REGEX.test(text))
    return { intent: "Price Inquiry", sentiment: "neutral", score: 0.78 };
  if (SHIP_REGEX.test(text))
    return { intent: "Shipping Inquiry", sentiment: "neutral", score: 0.76 };
  if (GREET_REGEX.test(text))
    return { intent: "Greeting", sentiment: "positive", score: 0.7 };
  return { intent: "Inquiry", sentiment: "neutral", score: 0.55 };
}

const REPLY_TEMPLATES: Record<StreamIntent, string> = {
  "Order Request": "আপনার অর্ডারের জন্য ধন্যবাদ ❤️ ইনবক্সে অ্যাড্রেস কনফার্ম করুন।",
  "Price Inquiry": "আপনার ইনবক্সে দেখুন প্লিজ ❤️ আজ রাতে লাইভ স্পেশাল ১৫% ডিসকাউন্ট!",
  "Payment Inquiry": "পেমেন্ট পেয়েছি ✅ ভেরিফাইড হলে শিপমেন্টে যাবে।",
  "Shipping Inquiry": "ঢাকার ভিতর ৬০ টাকা, বাইরে ১২০ টাকা। আজকেই পাঠিয়ে দিচ্ছি।",
  "Order Confirmation": "অর্ডার কনফার্মড ✅ বিকাশ/নগদ নম্বরে সেন্ড মানি করুন।",
  Greeting: "আসসালামু আলাইকুম ❤️ দেখুন আজকের লাইভ অফারগুলো।",
  Complaint: "আপনার সমস্যাটি আমরা টিমকে ফরওয়ার্ড করছি, ইনশাআল্লাহ দ্রুত সমাধান।",
  Inquiry: "আমরা দেখছি, একটু পরে ইনবক্সে জবাব দিচ্ছি।",
};

export const metaWebhookService = {
  provider: "Meta Graph Webhook v18",

  classify(event: MetaWebhookEvent, matchedSku?: string): ClassifiedMessage {
    const { intent, sentiment, score } = classify(event.messageText);
    return {
      event,
      detectedIntent: intent,
      sentiment,
      confidenceScore: score,
      matchedProductSku: matchedSku,
      aiSuggestedReply: REPLY_TEMPLATES[intent],
    };
  },

  toStreamMessage(
    userId: string,
    classified: ClassifiedMessage,
  ): StreamMessage {
    return {
      id: newId("sm"),
      userId,
      channel: classified.event.channel,
      platformUid: classified.event.platformUid,
      senderName: classified.event.senderName,
      messageText: classified.event.messageText,
      detectedIntent: classified.detectedIntent,
      sentiment: classified.sentiment,
      matchedProductSku: classified.matchedProductSku,
      aiSuggestedReply: classified.aiSuggestedReply,
      confidenceScore: classified.confidenceScore,
      processed: false,
      receivedAt: classified.event.receivedAt,
    };
  },
};
