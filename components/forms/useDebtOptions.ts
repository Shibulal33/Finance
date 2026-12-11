"use client";

import { useEffect, useState } from "react";
import type { DebtDto } from "@/types";

export function useDebtOptions(enabled: boolean, extraId?: string) {
  const key = `${enabled ? "1" : "0"}:${extraId ?? ""}`;
  const [result, setResult] = useState<{ key: string; debts: DebtDto[]; error: string } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/debts?outstanding=1&limit=100");
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load debts");
        let items = (data.items ?? []) as DebtDto[];
        if (extraId && !items.some((item) => item.id === extraId)) {
          const extra = await fetch(`/api/debts/${extraId}`);
          if (extra.ok) {
            const body = await extra.json();
            items = [body.debt as DebtDto, ...items];
          }
        }
        if (!cancelled) setResult({ key, debts: items, error: "" });
      } catch (caught) {
        if (!cancelled) {
          setResult({
            key,
            debts: [],
            error: caught instanceof Error ? caught.message : "Could not load debts",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, extraId, key]);

  return {
    debts: result?.key === key ? result.debts : [],
    loading: enabled && result?.key !== key,
    error: result?.key === key ? result.error : "",
  };
}
