"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Card, Field, Input, Notice, cx, inr } from "@/components/ui";

/** The association's permanent ICICI UPI QR (irttaa@icici). */
export const UPI_QR_IMAGE = "/payments/irttaa-upi-qr.jpg";
export const UPI_ID = "irttaa@icici";

const QUICK_AMOUNTS = [500, 1000, 2000];

/** Fee, optional contribution and total. */
export function ContributionCard({
  graduatingYear,
  registrationFee,
  voluntaryContribution,
  onContributionChange,
}: {
  graduatingYear: number;
  registrationFee: number;
  voluntaryContribution: number;
  onContributionChange: (amount: number) => void;
}) {
  const isQuick = QUICK_AMOUNTS.includes(voluntaryContribution);
  const [other, setOther] = useState(voluntaryContribution > 0 && !isQuick);
  const total = registrationFee + voluntaryContribution;

  const chip = (selected: boolean) =>
    cx(
      "h-11 rounded-lg border text-sm font-medium transition-colors",
      selected
        ? "border-brand-500 bg-brand-50 text-brand-700 ring-4 ring-brand-100"
        : "border-line bg-white text-ink hover:bg-canvas"
    );

  return (
    <Card title="Amount" description="Entry fee is set by batch year.">
      <div className="space-y-5">
        <Field group label="Contribution (optional)" hint="Supports scholarships and association activities. Tap again to remove.">
          <div className="grid grid-cols-4 gap-2 mb-2">
            {QUICK_AMOUNTS.map((amt) => {
              const selected = !other && voluntaryContribution === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setOther(false);
                    onContributionChange(selected ? 0 : amt);
                  }}
                  className={chip(selected)}
                >
                  {inr(amt)}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={other}
              onClick={() => {
                const next = !other;
                setOther(next);
                if (!next || isQuick) onContributionChange(0);
              }}
              className={chip(other)}
            >
              Other
            </button>
          </div>
          {other && (
            <Input
              autoFocus
              type="number"
              inputMode="numeric"
              min={0}
              step={50}
              aria-label="Other contribution amount"
              placeholder="Amount (₹)"
              value={voluntaryContribution || ""}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                onContributionChange(isNaN(val) ? 0 : Math.max(0, val));
              }}
            />
          )}
        </Field>

        <dl className="rounded-lg bg-canvas border border-line p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Entry fee ({graduatingYear} batch)</dt>
            <dd className="text-ink tabular-nums">{registrationFee > 0 ? inr(registrationFee) : "No fee"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Contribution</dt>
            <dd className="text-ink tabular-nums">{inr(voluntaryContribution)}</dd>
          </div>
          <div className="flex justify-between pt-2 border-t border-line text-base">
            <dt className="font-semibold text-ink">Total</dt>
            <dd className="font-semibold text-ink tabular-nums">{inr(total)}</dd>
          </div>
        </dl>

        {total === 0 && <Notice tone="success">Nothing to pay. This batch has free entry.</Notice>}
      </div>
    </Card>
  );
}

/** Pay to the permanent UPI QR, then type the last 4 digits of the UPI reference (UTR). */
export function UpiQrCard({
  total,
  utrLast4,
  onUtrChange,
  footer,
}: {
  total: number;
  utrLast4: string;
  onUtrChange: (utr: string) => void;
  footer?: React.ReactNode;
}) {
  return (
    <Card title="Pay by UPI" description={`Scan with any UPI app and pay exactly ${inr(total)}.`}>
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-2">
          <div className="text-3xl font-semibold tracking-tight text-ink tabular-nums">{inr(total)}</div>
          <Image
            src={UPI_QR_IMAGE}
            alt={`UPI QR code for the IRTT Alumni Association, UPI ID ${UPI_ID}`}
            width={761}
            height={1316}
            priority
            className="w-full max-w-[18rem] h-auto rounded-xl border border-line"
          />
          <div className="text-sm text-muted">
            UPI ID <span className="font-mono text-ink">{UPI_ID}</span>
          </div>
        </div>
        <Field
          label="Last 4 digits of the UPI reference"
          hint="After paying, find the reference number (UTR / UPI Ref No.) in the UPI app."
        >
          <Input
            required
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            pattern="[0-9]{4}"
            placeholder="0000"
            value={utrLast4}
            onChange={(e) => onUtrChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className="font-mono text-lg tracking-[0.4em]"
          />
        </Field>
        {footer}
      </div>
    </Card>
  );
}
