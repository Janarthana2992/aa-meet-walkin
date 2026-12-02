"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Search, UserPlus } from "lucide-react";
import { MEMBERSHIP_DISPLAY_LABELS, RegistrationMembershipType } from "@/server/constants";
import { Badge, Button, Input, Notice, api } from "@/components/ui";

export type SearchSource = "CHECKED_IN" | "ATTENDEE" | "MEMBER";

export interface SearchResult {
  key: string;
  source: SearchSource;
  full_name: string;
  email: string;
  mobile_hint: string | null;
  graduating_year: number | null;
  stream: string | null;
  membership_type: string | null;
}

const SOURCE_BADGE: Record<SearchSource, { label: string; tone: "green" | "blue" | "amber" }> = {
  CHECKED_IN: { label: "Already checked in", tone: "amber" },
  ATTENDEE: { label: "Registered for event", tone: "green" },
  MEMBER: { label: "Alumni list", tone: "blue" },
};

/**
 * One search box for the desk: finds people already checked in, on this
 * event's attendee list, or on the alumni list, by name, email or mobile.
 * Ends with "Add new" when the person is on none of them.
 */
export function PersonSearch({
  eventId,
  query,
  onQueryChange,
  onSelect,
  onSubmitText,
  onAddNew,
  busy,
  error,
}: {
  eventId: number;
  query: string;
  onQueryChange: (q: string) => void;
  onSelect: (result: SearchResult) => void;
  /** Enter pressed: exact email / mobile lookup */
  onSubmitText: (q: string) => void;
  onAddNew: () => void;
  busy?: boolean;
  error?: string | null;
}) {
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setSearchError(null);
    const t = setTimeout(() => {
      api<{ data: SearchResult[] }>(`/api/venue/search?eventId=${eventId}&q=${encodeURIComponent(q)}`)
        .then((res) => !cancelled && setResults(res.data))
        .catch((err) => !cancelled && setSearchError(err.message))
        .finally(() => !cancelled && setLoading(false));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, eventId]);

  const trimmed = query.trim();

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (results && results.length === 1) onSelect(results[0]);
          else if (trimmed) onSubmitText(trimmed);
        }}
        className="relative"
      >
        <Search className="w-4 h-4 text-muted absolute left-3.5 top-4 pointer-events-none" />
        <Input
          autoFocus
          type="search"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          aria-label="Search by name, email or mobile"
          placeholder="Name, email or mobile"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          className="pl-10"
        />
      </form>

      {(error || searchError) && <Notice tone="error">{error || searchError}</Notice>}

      {trimmed.length >= 2 && (
        <div className="rounded-lg border border-line overflow-hidden" aria-live="polite">
          {loading && !results ? (
            <div className="px-4 py-3 text-sm text-muted">Searching…</div>
          ) : results && results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-muted">
              No one matches &ldquo;{trimmed}&rdquo; on the attendee or alumni list.
            </div>
          ) : results ? (
            <ul className="divide-y divide-line">
              {results.map((r) => {
                const badge = SOURCE_BADGE[r.source];
                const member =
                  r.membership_type && r.membership_type in MEMBERSHIP_DISPLAY_LABELS
                    ? MEMBERSHIP_DISPLAY_LABELS[r.membership_type as RegistrationMembershipType]
                    : null;
                return (
                  <li key={r.key}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onSelect(r)}
                      className="w-full flex items-center gap-3 px-4 py-3 bg-white text-left hover:bg-canvas disabled:opacity-60"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-ink truncate">{r.full_name}</div>
                        <div className="text-sm text-muted truncate">
                          {[r.graduating_year, r.stream, r.mobile_hint].filter(Boolean).join(" · ") || r.email}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                          {member && r.source !== "CHECKED_IN" && <Badge tone="neutral">{member}</Badge>}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-muted shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      )}

      <div className="flex items-center gap-3 rounded-lg bg-canvas border border-line px-4 py-3">
        <div className="min-w-0 flex-1 text-sm">
          <div className="font-medium text-ink">Not on any list?</div>
          <div className="text-muted">Register them as a new alumnus.</div>
        </div>
        <Button size="sm" onClick={onAddNew} disabled={busy}>
          <UserPlus className="w-4 h-4" />
          Add new
        </Button>
      </div>
    </div>
  );
}
