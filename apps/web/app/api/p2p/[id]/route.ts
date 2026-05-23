import { NextResponse } from "next/server";
import { claimP2P, collectP2P, ClaimRaceError, loadAllP2P } from "@loop/core";

export const runtime = "nodejs";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json()) as { action: "claim" | "collect" };

  try {
    if (body.action === "claim") {
      const listing = await claimP2P(id);
      // Claim response carries the contact — that is the privacy reveal.
      return NextResponse.json(listing);
    }
    if (body.action === "collect") {
      const listing = await collectP2P(id);
      return NextResponse.json(listing);
    }
    return NextResponse.json({ error: "action must be 'claim' or 'collect'" }, { status: 400 });
  } catch (e) {
    if (e instanceof ClaimRaceError) {
      const all = await loadAllP2P();
      const current = all.find((l) => l.id === id);
      return NextResponse.json(
        { error: "already claimed", currentStatus: current?.status ?? "unknown" },
        { status: 409 }
      );
    }
    const message = e instanceof Error ? e.message : "unknown";
    return NextResponse.json(
      { error: message },
      { status: message.includes("not found") ? 404 : 500 }
    );
  }
}
