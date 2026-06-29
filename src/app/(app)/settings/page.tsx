"use client";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";

export default function SettingsPage() {
  const { locale, setLocale } = useLocale();
  return (
    <div className="space-y-6">
      <PageHeader titleKey="nav.settings" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Appearance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Dark mode</p>
                <p className="text-xs text-muted-foreground">Persistent via localStorage</p>
              </div>
              <ThemeToggle />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{t(locale, "common.language")}</p>
                <p className="text-xs text-muted-foreground">Bengali auto-applies Hind Siliguri font</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setLocale("en")}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${locale === "en" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                >
                  EN
                </button>
                <button
                  onClick={() => setLocale("bn")}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${locale === "bn" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                >
                  বাং
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Store profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label className="text-xs">Store name</Label>
              <Input defaultValue="Sadia's Live Shop" />
            </div>
            <div>
              <Label className="text-xs">Contact</Label>
              <Input defaultValue="sadia@deshi.shop" />
            </div>
            <div>
              <Label className="text-xs">bKash number (receiving)</Label>
              <Input defaultValue="01712-345678" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">AI auto-reply</p>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Auto-book Pathao</p>
              <Switch />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
