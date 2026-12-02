"use client";

import React, { useEffect, useState } from "react";
import { Download, IndianRupee } from "lucide-react";
import { EventRegistration } from "@/types/database.types";
import { toCsv } from "@/server/utils/csvExport";
import { Button, Card, Empty, Notice, Spinner, api, formatTime, inr } from "@/components/ui";

/** UPI payments with a UTR, one line each, newest first. */
export function PaymentsList({
  eventId,
  eventName,
  onSelect,
  reloadKey = 0,
}: {
  eventId: number;
  eventName: string;
  onSelect: (reg: EventRegistration) => void;
  reloadKey?: number;
}) {
  const [rows, setRows] = useState<EventRegistration[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ data: EventRegistration[] }>(`/api/admin/registrations?eventId=${eventId}`)
      .then((res) => !cancelled && setRows(res.data.filter((r) => r.utr_last4)))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [eventId, reloadKey]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!rows) return <Spinner />;

  const total = rows.reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0);

  const download = () => {
    const csv = toCsv(
      [
        { header: "Name", value: (r: EventRegistration) => r.full_name },
        { header: "UTR last 4", value: (r: EventRegistration) => r.utr_last4 },
        { header: "Amount", value: (r: EventRegistration) => r.total_amount },
        { header: "Paid at", value: (r: EventRegistration) => r.paid_at ?? r.checked_in_at },
      ],
      rows
    );
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${eventName.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-payments.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card
      padded={false}
      title={`Payments (${rows.length}) · ${inr(total)}`}
      action={
        rows.length > 0 ? (
          <Button size="sm" variant="secondary" onClick={download}>
            <Download className="w-4 h-4" /> CSV
          </Button>
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <Empty icon={IndianRupee} title="No payments yet">
          UPI payments with a UTR appear here.
        </Empty>
      ) : (
        <ul className="divide-y divide-line border-t border-line text-sm">
          {rows.map((r) => (
            <li key={r.registration_id}>
              <button
                type="button"
                onClick={() => onSelect(r)}
                className="w-full flex items-center gap-3 px-4 sm:px-5 py-2.5 text-left hover:bg-canvas"
              >
                <span className="flex-1 min-w-0 truncate font-medium text-ink">{r.full_name}</span>
                <span className="font-mono text-muted">UTR {r.utr_last4}</span>
                <span className="w-20 text-right font-semibold text-ink tabular-nums">{inr(r.total_amount)}</span>
                <span className="w-16 text-right text-xs text-muted hidden sm:inline">
                  {formatTime(r.paid_at ?? r.checked_in_at)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
