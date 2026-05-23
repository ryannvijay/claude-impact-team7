import { NextResponse } from "next/server";
import { estimateImpact, type Category, type Pathway } from "@loop/core";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") as Category | null;
  const pathway = searchParams.get("pathway") as Pathway | null;
  const qty = Number(searchParams.get("qty") ?? "1");
  if (!category || !pathway) {
    return NextResponse.json({ error: "category and pathway required" }, { status: 400 });
  }
  const result = estimateImpact({ category, pathway, qty });
  return NextResponse.json(result);
}
