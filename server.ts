import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface ProductSuggestion {
  id: string;
  source: 'DummyJSON' | 'Open Food Facts';
  name: string;
  brand: string;
  category: string;
  description: string;
  estimatedPriceUsd: number | null;
  manufacturerBarcode: string | null;
  barcodeFormat: 'EAN13' | 'UPC' | 'EAN8' | 'CODE128';
  imageUrl: string | null;
  sku: string | null;
}

function detectBarcodeFormat(code: string): 'EAN13' | 'UPC' | 'EAN8' | 'CODE128' {
  const digitsOnly = code.trim();
  if (/^\d{13}$/.test(digitsOnly)) return 'EAN13';
  if (/^\d{12}$/.test(digitsOnly)) return 'UPC';
  if (/^\d{8}$/.test(digitsOnly)) return 'EAN8';
  return 'CODE128';
}

function safeImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'PayFlowLabStore/1.0 (https://payflow.demo)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function mapCategoryToFrench(raw: string): string {
  const normalized = raw.toLowerCase();
  if (normalized.includes('laptop') || normalized.includes('computer') || normalized.includes('tablet')) {
    return 'Informatique';
  }
  if (normalized.includes('phone') || normalized.includes('smart') || normalized.includes('mobile')) {
    return 'Téléphonie';
  }
  if (normalized.includes('audio') || normalized.includes('headphone') || normalized.includes('electronic')) {
    return 'Électronique';
  }
  if (normalized.includes('beverage') || normalized.includes('drink') || normalized.includes('soda') || normalized.includes('water') || normalized.includes('juice') || normalized.includes('coffee')) {
    return 'Boissons';
  }
  if (normalized.includes('food') || normalized.includes('snack') || normalized.includes('chocolate') || normalized.includes('grocery') || normalized.includes('cereal')) {
    return 'Alimentation';
  }
  if (normalized.includes('beauty') || normalized.includes('fragrance') || normalized.includes('skin') || normalized.includes('cosmetic')) {
    return 'Beauté & Soin';
  }
  if (normalized.includes('watch') || normalized.includes('shirt') || normalized.includes('shoe') || normalized.includes('bag') || normalized.includes('fashion')) {
    return 'Mode & Accessoires';
  }
  if (normalized.includes('home') || normalized.includes('furniture') || normalized.includes('kitchen')) {
    return 'Maison';
  }
  return 'Catalogue général';
}

async function searchDummyJson(query: string): Promise<ProductSuggestion[]> {
  const url = `https://dummyjson.com/products/search?q=${encodeURIComponent(query)}&limit=8`;
  const data = (await fetchJsonWithTimeout(url, 6000)) as { products?: Array<Record<string, unknown>> };
  if (!Array.isArray(data?.products)) return [];

  return data.products
    .filter((p) => typeof p.title === 'string' && p.title.trim().length > 0)
    .map((p): ProductSuggestion => {
      const meta = (p.meta && typeof p.meta === 'object' ? p.meta : {}) as Record<string, unknown>;
      const rawBarcode = typeof meta.barcode === 'string' ? meta.barcode.trim() : '';
      const rawCategory = typeof p.category === 'string' ? p.category : 'Catalogue';
      const priceVal = typeof p.price === 'number' && Number.isFinite(p.price) ? p.price : null;
      return {
        id: `dj-${String(p.id ?? Math.random())}`,
        source: 'DummyJSON',
        name: String(p.title).trim(),
        brand: typeof p.brand === 'string' && p.brand.trim() ? p.brand.trim() : 'Marque diverse',
        category: mapCategoryToFrench(rawCategory),
        description:
          typeof p.description === 'string' && p.description.trim()
            ? p.description.trim().slice(0, 180)
            : 'Article importé depuis le catalogue en ligne DummyJSON.',
        estimatedPriceUsd: priceVal,
        manufacturerBarcode: rawBarcode || null,
        barcodeFormat: rawBarcode ? detectBarcodeFormat(rawBarcode) : 'EAN13',
        imageUrl: safeImageUrl(p.thumbnail),
        sku: typeof p.sku === 'string' && p.sku.trim() ? p.sku.trim() : null,
      };
    });
}

async function searchOpenFoodFacts(query: string): Promise<ProductSuggestion[]> {
  const fields = 'code,product_name,brands,categories,image_front_small_url,image_front_url,quantity';
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    query
  )}&search_simple=1&action=process&json=1&page_size=8&fields=${fields}`;
  const data = (await fetchJsonWithTimeout(url, 6500)) as { products?: Array<Record<string, unknown>> };
  if (!Array.isArray(data?.products)) return [];

  return data.products
    .filter((p) => typeof p.product_name === 'string' && p.product_name.trim().length > 0)
    .map((p): ProductSuggestion => {
      const code = typeof p.code === 'string' ? p.code.replace(/\D/g, '') : '';
      const rawBrand = typeof p.brands === 'string' ? p.brands.split(',')[0].trim() : '';
      const rawQty = typeof p.quantity === 'string' ? p.quantity.trim() : '';
      const rawCat = typeof p.categories === 'string' ? p.categories.split(',')[0].trim() : 'Alimentation';
      return {
        id: `off-${code || Math.random()}`,
        source: 'Open Food Facts',
        name: String(p.product_name).trim() + (rawQty ? ` (${rawQty})` : ''),
        brand: rawBrand || 'Fabricant enregistré',
        category: mapCategoryToFrench(rawCat),
        description: rawQty
          ? `Conditionnement : ${rawQty}. Code-barres fabricant vérifié Open Food Facts.`
          : 'Fiche article et code-barres fabricant issus d’Open Food Facts.',
        estimatedPriceUsd: null,
        manufacturerBarcode: code || null,
        barcodeFormat: code ? detectBarcodeFormat(code) : 'EAN13',
        imageUrl: safeImageUrl(p.image_front_small_url || p.image_front_url),
        sku: null,
      };
    });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/products/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (rawQuery.length < 2) {
      res.status(400).json({ error: 'Veuillez saisir au moins 2 caractères.' });
      return;
    }

    const query = rawQuery.slice(0, 80);

    const [dummyResult, offResult] = await Promise.allSettled([
      searchDummyJson(query),
      searchOpenFoodFacts(query),
    ]);

    const suggestions: ProductSuggestion[] = [];
    const activeSources: string[] = [];
    const errors: string[] = [];

    if (dummyResult.status === 'fulfilled') {
      suggestions.push(...dummyResult.value);
      activeSources.push('DummyJSON');
    } else {
      errors.push('DummyJSON indisponible');
    }

    if (offResult.status === 'fulfilled') {
      suggestions.push(...offResult.value);
      activeSources.push('Open Food Facts');
    } else {
      errors.push('Open Food Facts indisponible');
    }

    // Deduplicate by normalized name + barcode
    const seen = new Set<string>();
    const uniqueSuggestions = suggestions.filter((item) => {
      const key = `${item.name.toLowerCase()}|${item.manufacturerBarcode ?? ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    res.json({
      query,
      suggestions: uniqueSuggestions.slice(0, 14),
      sources: activeSources,
      warnings: errors,
    });
  });

  app.get('/api/products/barcode/:code', async (req, res) => {
    const cleanCode = String(req.params.code || '').replace(/\D/g, '');
    if (cleanCode.length < 8 || cleanCode.length > 14) {
      res.status(400).json({ error: 'Code-barres invalide (8 à 14 chiffres requis).' });
      return;
    }

    try {
      const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
        cleanCode
      )}.json?fields=code,product_name,brands,categories,image_front_small_url,image_front_url,quantity`;
      const data = (await fetchJsonWithTimeout(url, 6000)) as {
        status?: number;
        product?: Record<string, unknown>;
      };

      if (data?.status === 1 && data.product && typeof data.product.product_name === 'string') {
        const p = data.product;
        const rawBrand = typeof p.brands === 'string' ? p.brands.split(',')[0].trim() : '';
        const rawQty = typeof p.quantity === 'string' ? p.quantity.trim() : '';
        const rawCat = typeof p.categories === 'string' ? p.categories.split(',')[0].trim() : 'Alimentation';
        const suggestion: ProductSuggestion = {
          id: `off-${cleanCode}`,
          source: 'Open Food Facts',
          name: String(p.product_name).trim() + (rawQty ? ` (${rawQty})` : ''),
          brand: rawBrand || 'Fabricant enregistré',
          category: mapCategoryToFrench(rawCat),
          description: rawQty
            ? `Conditionnement : ${rawQty}. Trouvé par code-barres fabricant.`
            : 'Article trouvé via le code-barres fabricant.',
          estimatedPriceUsd: null,
          manufacturerBarcode: cleanCode,
          barcodeFormat: detectBarcodeFormat(cleanCode),
          imageUrl: safeImageUrl(p.image_front_small_url || p.image_front_url),
          sku: null,
        };
        res.json({ found: true, product: suggestion });
        return;
      }

      res.json({ found: false, product: null });
    } catch {
      res.status(502).json({ error: 'Impossible de contacter le registre code-barres en ligne.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
