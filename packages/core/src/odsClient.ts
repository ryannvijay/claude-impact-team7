// Opendatasoft v2.1 records endpoint. Used only by the offline refresh script.
// Do not import from runtime code (API / MCP) — the seed on disk is the source of truth.

export type OdsRecord<T> = { record: { id: string; fields: T } };
export type OdsResponse<T> = { total_count: number; records: OdsRecord<T>[] };

export async function fetchOds<T>(opts: {
  base: string;          // e.g. "https://discover.data.vic.gov.au/api/explore/v2.1"
  datasetId: string;
  where?: string;        // ODS where clause
  select?: string;
  limit?: number;        // page size, max 100 by ODS contract
  offset?: number;
}): Promise<OdsResponse<T>> {
  const u = new URL(`${opts.base}/catalog/datasets/${opts.datasetId}/records`);
  if (opts.where)  u.searchParams.set("where", opts.where);
  if (opts.select) u.searchParams.set("select", opts.select);
  u.searchParams.set("limit", String(opts.limit ?? 100));
  u.searchParams.set("offset", String(opts.offset ?? 0));
  const res = await fetch(u, { headers: { "Accept": "application/json" } });
  if (!res.ok) throw new Error(`ODS ${res.status} ${u.pathname}`);
  return (await res.json()) as OdsResponse<T>;
}

export async function fetchAllOds<T>(opts: Parameters<typeof fetchOds<T>>[0]): Promise<T[]> {
  const out: T[] = [];
  let offset = 0;
  const limit = opts.limit ?? 100;
  while (true) {
    const page = await fetchOds<T>({ ...opts, limit, offset });
    out.push(...page.records.map((r) => r.record.fields));
    offset += page.records.length;
    if (page.records.length < limit || offset >= page.total_count) break;
  }
  return out;
}
