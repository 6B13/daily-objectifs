import { Html5Qrcode, Html5QrcodeSupportedFormats as F } from "html5-qrcode";

let scanner: Html5Qrcode | null = null;

export async function startScan(elementId: string, onCode: (code: string) => void): Promise<void> {
  await stopScan();
  scanner = new Html5Qrcode(elementId, {
    verbose: false,
    formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E],
  });
  let done = false;
  await scanner.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: { width: 260, height: 140 } },
    (text) => {
      if (done) return;
      done = true;
      stopScan().finally(() => onCode(text));
    },
    undefined,
  );
}

export async function stopScan(): Promise<void> {
  const s = scanner;
  scanner = null;
  if (!s) return;
  try {
    if (s.isScanning) await s.stop();
    s.clear();
  } catch {
    /* already stopped */
  }
}

export type Product = {
  code: string;
  name: string;
  brand: string;
  serving: number; // grams suggested
  per100: { kcal: number; p: number; c: number; f: number };
  score: string;
};

const n = (v: unknown) => {
  const x = Number(v);
  return Number.isFinite(x) && x >= 0 ? x : 0;
};

export async function lookup(code: string): Promise<Product | null> {
  const fields = "product_name,product_name_fr,brands,nutriments,nutriscore_grade,serving_quantity";
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error("Open Food Facts " + res.status);
  }
  const j = await res.json();
  if (j.status !== 1 || !j.product) return null;
  const p = j.product, m = p.nutriments || {};
  const kcal = n(m["energy-kcal_100g"]) || n(m["energy_100g"]) / 4.184;
  const g = String(p.nutriscore_grade || "").toUpperCase();
  return {
    code,
    name: String(p.product_name_fr || p.product_name || "Produit " + code),
    brand: String(p.brands || "").split(",")[0].trim(),
    serving: Math.round(n(p.serving_quantity)) || 100,
    per100: { kcal, p: n(m.proteins_100g), c: n(m.carbohydrates_100g), f: n(m.fat_100g) },
    score: ["A", "B", "C", "D", "E"].includes(g) ? g : "",
  };
}
