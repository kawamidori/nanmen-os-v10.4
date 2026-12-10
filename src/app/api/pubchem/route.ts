import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const cas = req.nextUrl.searchParams.get("cas")?.trim();
  if (!cas) return NextResponse.json({ error: "Missing CAS" }, { status: 400 });
  try {
    const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(
      cas
    )}/property/MolecularWeight,Title,IUPACName/JSON`;
    const resp = await fetch(url, { headers: { "User-Agent": "NanmenScentLabOS/10.0" } });
    if (!resp.ok) return NextResponse.json({ error: "CAS not found in PubChem" }, { status: 404 });
    const data = await resp.json();
    const prop = data?.PropertyTable?.Properties?.[0];
    if (!prop) return NextResponse.json({ error: "No properties returned" }, { status: 404 });
    return NextResponse.json({
      cas,
      name_en: prop.Title || cas,
      mol_w: Number(parseFloat(prop.MolecularWeight || "200").toFixed(2)),
      iupac: prop.IUPACName || "",
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 500 });
  }
}
