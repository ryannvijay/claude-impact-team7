import { NextResponse } from "next/server";
import { loadAllP2P, createP2P, type P2PListing } from "@loop/core";

export const runtime = "nodejs";

export async function GET() {
  const listings = await loadAllP2P();
  // Redact contact on open listings — only the claimer sees it.
  const redacted = listings.map((l) =>
    l.status === "open"
      ? { ...l, contactEmail: undefined, contactPhone: undefined }
      : l
  );
  return NextResponse.json({ listings: redacted });
}

export async function POST(req: Request) {
  const body = (await req.json()) as Omit<P2PListing, "id" | "status" | "createdAt" | "claimedAt">;
  if (!body.title || !body.category || !body.suburb) {
    return NextResponse.json({ error: "title, category, and suburb required" }, { status: 400 });
  }
  if (!body.contactEmail && !body.contactPhone) {
    return NextResponse.json({ error: "provide at least one of contactEmail or contactPhone" }, { status: 400 });
  }
  const listing = await createP2P(body);
  // Don't echo contact in the 201 — the listing is public-redacted from this point.
  return NextResponse.json(
    { ...listing, contactEmail: undefined, contactPhone: undefined },
    { status: 201 }
  );
}
