"use client";

import { useState } from "react";
import { Sparkles, Copy, RefreshCw, Wand2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";
import { toast } from "sonner";

type Style = "casual" | "highEnergy" | "eid" | "festive" | "testimonial";

const STYLE_KEYS: Record<Style, string> = {
  casual: "ai.style.casual",
  highEnergy: "ai.style.highEnergy",
  eid: "ai.style.eid",
  festive: "ai.style.festive",
  testimonial: "ai.style.testimonial",
};

const TEMPLATES: Record<Style, { copy: string; hashtags: string[]; brief: string }> = {
  casual: {
    copy:
      "Hey fam! 👋 নতুন স্টক এসে গেছে — soft cotton three-piece just ৳1,450! ঢাকায় ৳80, ঢাকার বাইরে ৳120। Comment 'A1' to grab yours 💛",
    hashtags: ["#DeshiDrops", "#ThreePiece", "#EidCollection", "#DhakaFashion", "#MadeinBD"],
    brief: "Square carousel (1080×1080) · 4 slides · Lifestyle hero shot + 3 outfit angles · Caption above · CTA: Comment to order",
  },
  highEnergy: {
    copy:
      "🔥 LIVE NOW! প্রথম ২০ জনের জন্য FLASH DEAL — ৳1,450 থেকে ৳1,199! ⏰ স্টক সীমিত, স্ক্রিনশট এখনই নিন। 1️⃣ Comment SKU  2️⃣ DM address  3️⃣ Pay bKash — Done in 60s",
    hashtags: ["#FlashDrop", "#LiveSale", "#DeshiCommerce", "#LimitedStock", "#ShopNow"],
    brief: "Vertical reel 15s · High-tempo lo-fi beat · Fast zoom on price drop · Bold red/yellow palette · End card: SKU + price",
  },
  eid: {
    copy:
      "✨ ঈদের আনন্দ এবার স্টাইলেও! 🌙 Premium three-piece Eid collection 2026 — sizes M-XL, hand-embroidered dupatta। গ্র্যান্ড ওপেনিং অফার ৳1,450 (regular ৳1,850)। Pre-book আজই — delivery ঈদের আগে 🚚",
    hashtags: ["#Eid2026", "#EidCollection", "#ThreePiece", "#BangladeshFashion", "#PreOrderNow"],
    brief: "Moody evening photography · Crescent + lantern accents · Champagne-gold palette · 9-slide carousel with story arc",
  },
  festive: {
    copy:
      "🎉 Festive Drop just landed! 5 new SKUs · 1 সপ্তাহের জন্য exclusive pricing · Festive combo bundle ৳2,999 (save ৳600)। Tag a friend who needs this 💝",
    hashtags: ["#FestiveDrop", "#NewArrivals", "#ComboOffer", "#GiftIdeas", "#DeshiStyle"],
    brief: "Festive flat-lay + 3 model shots · Gift-box mockup · Mix of warm reds, golds, and whites · 6-slide carousel",
  },
  testimonial: {
    copy:
      "Don't take our word — here's what Sadia said: 'আলহামদুলিল্লাহ! কাপড়ের quality unreal। পরিবার সবাই ordered 3 more pieces' 💬⭐⭐⭐⭐⭐ (412 reviews, 4.9/5)। আপনার trust — our responsibility।",
    hashtags: ["#CustomerLove", "#TrustedSeller", "#Reviews", "#5StarService", "#DeshiCommerce"],
    brief: "Quote-card design · Customer photo + 5-star badge · Real WhatsApp screenshot collage · Soft beige/cream palette",
  },
};

export function CampaignGenerator() {
  const { locale } = useLocale();
  const [product, setProduct] = useState("Premium Cotton Three-Piece — Eid collection 2026, sizes M-XL, ৳1,450");
  const [style, setStyle] = useState<Style>("eid");
  const [cta, setCta] = useState("Comment 'A1' to order — limited stock");
  const [generating, setGenerating] = useState(false);
  const [out, setOut] = useState(TEMPLATES.eid);

  const generate = () => {
    setGenerating(true);
    setTimeout(() => {
      setOut(TEMPLATES[style]);
      setGenerating(false);
      toast.success("Campaign generated", { description: `${STYLE_KEYS[style]} · ${style}` });
    }, 1100);
  };

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text);
    toast.success(t(locale, "common.copied"));
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Wand2 className="size-4 text-primary" /> Compose
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">{t(locale, "ai.input.product")}</label>
            <Textarea
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              rows={4}
              placeholder={t(locale, "ai.input.product.placeholder")}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">{t(locale, "ai.input.style")}</label>
            <Tabs value={style} onValueChange={(v) => setStyle(v as Style)}>
              <TabsList className="flex flex-wrap">
                {Object.keys(STYLE_KEYS).map((k) => (
                  <TabsTrigger key={k} value={k}>
                    {t(locale, STYLE_KEYS[k as Style])}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">{t(locale, "ai.input.cta")}</label>
            <Input value={cta} onChange={(e) => setCta(e.target.value)} />
          </div>
          <Button onClick={generate} disabled={generating} className="w-full gap-1.5">
            {generating ? (
              <>
                <RefreshCw className="size-3.5 animate-spin" /> {t(locale, "ai.generating")}
              </>
            ) : (
              <>
                <Sparkles className="size-3.5" /> {t(locale, "ai.generate")}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">{t(locale, "ai.output.copy")}</CardTitle>
            <Button size="sm" variant="ghost" className="gap-1" onClick={() => copy(out.copy)}>
              <Copy className="size-3" /> Copy
            </Button>
          </CardHeader>
          <CardContent>
            <p className="rounded-md border bg-muted/30 p-3 text-sm leading-relaxed">{out.copy}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {out.hashtags.map((h) => (
                <Badge key={h} variant="muted">
                  {h}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t(locale, "ai.output.creative")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="rounded-md border bg-gradient-to-br from-primary/5 to-card p-3 text-xs leading-relaxed text-muted-foreground">
              {out.brief}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
