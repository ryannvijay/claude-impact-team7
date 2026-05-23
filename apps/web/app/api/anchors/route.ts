import { NextResponse } from "next/server";
import { loadAnchors } from "@loop/core";

export async function GET() {
  const { official, community, meta } = await loadAnchors();
  return NextResponse.json({ official, community, meta });
}
