import { NextRequest, NextResponse } from "next/server";
import { deskEventGuard, guardStatus } from "@/server/auth/request";
import { memberRepository } from "@/server/repositories/member.repository";
import { preRegistrationRepository } from "@/server/repositories/preRegistration.repository";
import { registrationRepository } from "@/server/repositories/registration.repository";
import { normalizeEmail } from "@/server/utils/csv";

export const dynamic = "force-dynamic";

export type SearchSource = "CHECKED_IN" | "ATTENDEE" | "MEMBER";

export interface DeskSearchResult {
  key: string;
  source: SearchSource;
  full_name: string;
  email: string;
  mobile_hint: string | null;
  graduating_year: number | null;
  stream: string | null;
  membership_type: string | null;
}

const maskMobile = (m: string | null) => {
  const digits = (m || "").replace(/\D/g, "");
  return digits.length >= 4 ? `•••• ${digits.slice(-4)}` : null;
};

/**
 * One desk search (name, email or mobile) over: people already checked in,
 * this event's attendee list, and the alumni list. A person appears once,
 * under the most relevant list (checked in > attendee > alumni).
 */
export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams;
  const eventId = Number(params.get("eventId"));
  const q = (params.get("q") || "").trim();
  if (!eventId) {
    return NextResponse.json({ success: false, error: "eventId is required" }, { status: 400 });
  }
  const denied = await deskEventGuard(req, eventId, true);
  if (denied) {
    return NextResponse.json({ success: false, error: denied }, { status: guardStatus(denied) });
  }
  if (q.length < 2) return NextResponse.json({ success: true, data: [] });

  const [checkedIn, attendees, members] = await Promise.all([
    registrationRepository.listRegistrations({ eventId, search: q, limit: 10 }).catch(() => []),
    preRegistrationRepository.listByEvent(eventId, { search: q, limit: 15 }),
    memberRepository.listMembers({ search: q, limit: 15 }),
  ]);

  const seen = new Set<string>();
  const out: DeskSearchResult[] = [];
  const add = (r: Omit<DeskSearchResult, "key">) => {
    const email = normalizeEmail(r.email);
    if (!email || seen.has(email)) return;
    seen.add(email);
    out.push({ ...r, email, key: `${r.source}:${email}` });
  };

  checkedIn.slice(0, 10).forEach((r) =>
    add({
      source: "CHECKED_IN",
      full_name: r.full_name,
      email: r.email,
      mobile_hint: maskMobile(r.mobile),
      graduating_year: r.graduating_year,
      stream: r.stream,
      membership_type: r.membership_type_used,
    })
  );
  attendees.forEach((r) =>
    add({
      source: "ATTENDEE",
      full_name: r.full_name,
      email: r.email,
      mobile_hint: maskMobile(r.mobile),
      graduating_year: r.graduating_year,
      stream: r.stream,
      membership_type: r.membership_type,
    })
  );
  members.forEach((m) =>
    add({
      source: "MEMBER",
      full_name: m.full_name,
      email: m.email,
      mobile_hint: maskMobile(m.mobile),
      graduating_year: m.graduating_year,
      stream: m.stream,
      membership_type: m.membership_type,
    })
  );

  return NextResponse.json({ success: true, data: out.slice(0, 25) });
}
