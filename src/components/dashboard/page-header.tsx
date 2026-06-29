"use client";

import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";

export function PageHeader({
  titleKey,
  subtitleKey,
  right,
}: {
  titleKey: string;
  subtitleKey?: string;
  right?: React.ReactNode;
}) {
  const { locale } = useLocale();
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-balance">{t(locale, titleKey)}</h1>
        {subtitleKey && <p className="mt-1 text-sm text-muted-foreground">{t(locale, subtitleKey)}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}
