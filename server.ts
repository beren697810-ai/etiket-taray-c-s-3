import {
  GoogleGenAI,
  Type,
  ThinkingLevel,
  type GenerateContentResponse,
} from "@google/genai";
import dotenv from "dotenv";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";
const FALLBACK_MODEL_NAME = "gemini-3.5-flash-lite";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY ortam değişkeni tanımlı değil. Lütfen Settings > Secrets panelinden API anahtarınızı kontrol edin.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED");
}

function extractApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("GEMINI_API_KEY")) {
    return { status: 500, message: raw };
  }
  if (raw.includes("403") || raw.includes("PERMISSION_DENIED") || raw.includes("API_KEY_INVALID")) {
    console.warn("[Gemini API] Auth/Key issue:", raw.slice(0, 200));
    return {
      status: 403,
      message: "Gemini API anahtarı geçersiz veya yetkisiz. Lütfen Settings > Secrets panelinden anahtarınızı kontrol edin.",
    };
  }
  if (isQuotaError(err)) {
    console.warn("[Gemini API] Quota exhausted:", raw.slice(0, 200));
    return {
      status: 429,
      message: "API kullanım kotası doldu. Kotayı artırmak için Settings > Secrets panelinden faturalandırması etkin bir API anahtarı seçebilir veya daha sonra tekrar deneyebilirsiniz.",
    };
  }
  if (raw.includes("404") || raw.includes("NOT_FOUND")) {
    console.warn("[Gemini API] Model not found:", raw.slice(0, 200));
    return {
      status: 404,
      message: "İstenen yapay zeka modeli bulunamadı.",
    };
  }
  console.error("[Gemini API Error]", err);
  return {
    status: 500,
    message: "Yapay zeka yanıtı alınırken bir sorun oluştu. Lütfen tekrar deneyin.",
  };
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isDailyQuota = msg.includes("PerDay") || msg.includes("QuotaFailure");
      const isTransient =
        !isDailyQuota &&
        (msg.includes("503") || msg.includes("500") || msg.includes("ECONNRESET") || msg.includes("429"));
      if (!isTransient || i === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Lookup barcode in OpenFoodFacts public database
  app.get("/api/barcode/:code", async (req: Request, res: Response) => {
    const rawCode = String(req.params.code || "").trim();
    if (!rawCode || rawCode.length > 64 || !/^[a-zA-Z0-9\-_.]+$/.test(rawCode)) {
      res.status(400).json({ error: "Geçersiz barkod formatı." });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(rawCode)}.json`;
      const response = await fetch(url, {
        headers: {
          "User-Agent": "MarketBarkodAsistani/1.0 (https://bhcbiyokimya.github.io)",
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.json({ found: false });
        return;
      }

      const data = (await response.json()) as {
        status?: number;
        product?: {
          product_name_tr?: string;
          product_name?: string;
          generic_name_tr?: string;
          generic_name?: string;
          brands?: string;
          quantity?: string;
          ingredients_text_tr?: string;
          ingredients_text?: string;
          allergens_tags?: string[];
          nutriscore_grade?: string;
        };
      };

      if (data.status !== 1 || !data.product) {
        res.json({ found: false });
        return;
      }

      const p = data.product;
      const baseTitle =
        p.product_name_tr ||
        p.product_name ||
        p.generic_name_tr ||
        p.generic_name ||
        "";
      const brand = p.brands ? p.brands.split(",")[0].trim() : "";
      const quantity = p.quantity ? p.quantity.trim() : "";
      const titleParts = [brand, baseTitle, quantity].filter(Boolean);
      const title = titleParts.join(" ").trim() || `Barkod ${rawCode}`;

      const ingredientsText = p.ingredients_text_tr || p.ingredients_text || "";
      const allergens = (p.allergens_tags || [])
        .map((tag) => tag.replace(/^[a-z]{2}:/, "").replace(/-/g, " "))
        .filter(Boolean);

      const descSections: string[] = [];
      if (ingredientsText) {
        descSections.push(`İçindekiler: ${ingredientsText}`);
      }
      if (allergens.length > 0) {
        descSections.push(`Alerjen Uyarıları: ${allergens.join(", ")}`);
      }
      if (p.nutriscore_grade) {
        descSections.push(`Nutri-Score: ${p.nutriscore_grade.toUpperCase()}`);
      }

      res.json({
        found: true,
        product: {
          title: title.slice(0, 150),
          desc: (descSections.join("\n\n") || "Açıklama bilgisi OpenFoodFacts veritabanında bulunamadı; eklemek için düzenleyebilirsiniz.").slice(0, 1000),
          source: "OpenFoodFacts",
        },
      });
    } catch {
      res.status(502).json({ error: "Online barkod veritabanına bağlanılamadı." });
    }
  });

  // Analyze product ingredients & meanings using Gemini structured output
  app.post("/api/ai/analyze-ingredients", async (req: Request, res: Response) => {
    const { barcode, title, desc } = req.body as {
      barcode?: string;
      title?: string;
      desc?: string;
    };

    if (!title || typeof title !== "string" || !title.trim()) {
      res.status(400).json({ error: "Analiz için ürün adı gereklidir." });
      return;
    }

    try {
      const ai = getGeminiClient();
      const prompt = `Aşağıdaki market ürünü için tüketicinin anlayabileceği, bilimsel açıdan doğru ve net bir içerik analizi hazırla.

Barkod: ${barcode || "Belirtilmedi"}
Ürün Adı: ${title.trim()}
Ürün Açıklaması / İçindekiler: ${(desc || "Açıklama girilmemiş.").trim()}

Görevlerin:
1. "summary": Ürünün ne olduğunu ve içerik profilini 1-2 sade cümleyle özetle.
2. "ingredients": Ürün açıklamasında geçen her bir bileşeni, E-kodunu, katkı maddesini veya kimyasal/biyokimyasal terimi tek tek açıkla. Eğer açıklamada açık bir içindekiler listesi yoksa, ürün adından ve notlardan yola çıkarak bu ürün kategorisindeki temel bileşenleri ve dikkat edilmesi gereken maddeleri açıkla.
   - "name": Bileşenin adı (örn. "E322 (Lesitin)" veya "Sızma Zeytinyağı").
   - "category": Kısa tür adı (örn. "Emülgatör", "Koruyucu", "Ana Bileşen", "Tatlandırıcı", "Vitamin / Mineral").
   - "meaning": Bu maddenin tam olarak ne olduğu, neden ürüne konulduğu ve vücut/tüketim açısından ne anlama geldiği (2-3 anlaşılır cümle).
   - "cautionLevel":
     * "normal" (Yeşil / Genel Güvenli: izin verilen düzeylerde genel tüketimde güvenli kabul edilen E100, E160a, E163, E101, E300, E440, E410, E414, E418, E442, E444, E445, E476, E901, su, yoğurt, doğal mineralli su gibi bileşenler),
     * "dikkat" (Sarı / Miktar & Hassasiyet Notu: E200, E202, E211, E322 soya notu, E330, E331, E332, E338, E296, E407, E412, E415, E420, E422, E471, E500, E501, E503, E553b, E621, E950, E952, E954, E955, E960, E150d, E160e, E133, kafein, laktoz, orta düzey ilave şeker gibi miktar veya hassasiyet notu taşıyanlar),
     * "alerjen" (Kırmızı / Özel Dikkat: E951 aspartam/PKU, E223 sülfit/astım, E450/E452 böbrek-fosfat, E627/E631 gut-ürik asit, yüksek ilave şeker >8 g/100 mL veya bilinen alerjenler).
3. "allergens": Tespit edilen veya potansiyel alerjenlerin kısa Türkçe listesi (yoksa boş dizi).
4. "usageAndStorage": Ürün için pratik saklama ve kullanım tavsiyesi (1-2 cümle).
5. "suggestedQuestions": Kullanıcının bu ürün hakkında yapay zekaya sorabileceği 4 adet kısa, doğal ve merak uyandıran Türkçe soru (örneğin "Günde ne kadar tüketmek uygun?", "İçindeki E-kodları neden bu rengi aldı?" gibi).`;

      const runAnalyze = (model: string, thinkingLevel: ThinkingLevel) =>
        withRetry(() =>
          ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel },
              systemInstruction:
                "Sen biyokimya, gıda bilimi ve tüketici sağlığı konusunda uzman, sade ve anlaşılır Türkçe konuşan bir ürün içerik analisti asistanısın. Abartıdan ve korku dilinden kaçın, objektif ve bilimsel açıklamalar yap.",
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  ingredients: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        category: { type: Type.STRING },
                        meaning: { type: Type.STRING },
                        cautionLevel: { type: Type.STRING },
                      },
                      required: ["name", "category", "meaning", "cautionLevel"],
                    },
                  },
                  allergens: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  usageAndStorage: { type: Type.STRING },
                  suggestedQuestions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  "summary",
                  "ingredients",
                  "allergens",
                  "usageAndStorage",
                  "suggestedQuestions",
                ],
              },
            },
          })
        );

      let response: GenerateContentResponse;
      try {
        response = await runAnalyze(MODEL_NAME, ThinkingLevel.LOW);
      } catch (primaryErr) {
        if (isQuotaError(primaryErr)) {
          response = await runAnalyze(FALLBACK_MODEL_NAME, ThinkingLevel.MINIMAL);
        } else {
          throw primaryErr;
        }
      }

      const text = (response.text || "{}").trim();
      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // Streaming AI chat endpoint scoped to EtiketRehberi AI (Sade Anlatım / Uzman Modu / Otomatik)
  app.post("/api/ai/chat", async (req: Request, res: Response) => {
    const {
      barcode,
      title,
      desc,
      verificationStatus,
      nutritionSummary,
      allergens,
      eCodes,
      mode,
      history,
      message,
    } = req.body as {
      barcode?: string;
      title?: string;
      desc?: string;
      verificationStatus?: string;
      nutritionSummary?: string;
      allergens?: string;
      eCodes?: string;
      mode?: "auto" | "simple" | "expert";
      history?: Array<{ role: "user" | "model"; text: string }>;
      message?: string;
    };

    if (!message || typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Lütfen bir soru yazın." });
      return;
    }

    const expertPatterns = [
      /\badi\b/i,
      /kabul edilebilir günlük alım/i,
      /\befsa\b/i,
      /\bjecfa\b/i,
      /\btgk\b/i,
      /gkgm/i,
      /kodeks/i,
      /yönetmeli[kğ]/i,
      /tüzü[kğ]/i,
      /1333\/2008/i,
      /mevzuat/i,
      /regülasyon/i,
      /biyokimya/i,
      /mekanizma/i,
      /metabolik/i,
      /metabolizma/i,
      /patofizyoloji/i,
      /hidrofilik/i,
      /lipofilik/i,
      /\bhlb\b/i,
      /\bph\b/i,
      /\bpka\b/i,
      /tamponlama/i,
      /demineralizasyon/i,
      /inorganik fosfat/i,
      /fosfat yükü/i,
      /\brenal\b/i,
      /pürin/i,
      /ürik asit/i,
      /fenilalanin hidroksilaz/i,
      /toksikoloji/i,
      /toksikolojik/i,
      /mikrobiyal inhibisyon/i,
      /iyonik/i,
      /molekül/i,
      /mg\/kg/i,
      /uzman modu/i,
      /bilimsel\s*(&|ve)?\s*mevzuat/i,
      /tarım ve orman/i,
    ];

    const resolvedMode: "simple" | "expert" =
      mode === "expert"
        ? "expert"
        : mode === "simple"
        ? "simple"
        : expertPatterns.some((rx) => rx.test(message))
        ? "expert"
        : "simple";

    try {
      const ai = getGeminiClient();

      const commonColorRules = `Trafik Işığı Renk Rehberi (Yeşil / Sarı / Kırmızı) kuralları:
- **Yeşil (Genel Güvenli)**: İzin verilen düzeylerde genel tüketimde güvenli ve yaygın özel uyarı gerektirmeyen öğeler (örn. E100, E160a, E163, E101, E300, E440, E410, E414, E418, E442, E444, E445, E476, E901, su, yoğurt, doğal mineralli su).
- **Sarı (Miktar / Hassasiyet Notu)**: Yasal sınırlar içinde güvenli olup aşırı tüketimde mide/diş hassasiyeti yaratabilen veya belirli grupların dikkat etmesi gerekenler (E200, E202, E211, E322 soya notu, asitler E330/E331/E332/E338/E296, E407, E412, E415, E420, E422, E471, E500/E501/E503, E553b, E621, tatlandırıcılar E950/E952/E954/E955/E960, E150d, E160e, E133, kafein, laktoz).
- **Kırmızı (Özel Dikkat)**: Otomatik olarak zehir/zararlı demek DEĞİLDİR; E951 (PKU/fenilalanin), E223 (sülfit/astım), E450/E452 (böbrek/fosfor), E627/E631 (gut/ürik asit), yüksek ilave şeker (>8 g/100 mL) veya "Ambalaj Kontrolü Gerekli" gibi özel tıbbi/etiket dikkatlerini belirtir.`;

      const modeInstructions =
        resolvedMode === "expert"
          ? `AKTİF MOD: **UZMAN MODU (Bilimsel, Biyokimyasal & Mevzuat Detayı)**
Bu modda akademik/profesyonel derinlikte, net, bilimsel ve kaynak dayanaklı yanıt ver:
1. **Biyokimyasal & Gıda Teknolojisi Mekanizması**:
   - Emülgatörlerde hidrofilik-lipofilik denge (HLB) ve ara yüzey gerilimi azaltma;
   - Asitlik düzenleyicilerde (E330, E338, E296 vb.) pKa, pH tamponlama ve diş minesi hidroksiapatit demineralizasyon eşiği (kritik pH ~5.5);
   - Koruyucularda (E200/E202, E211) dissosiye olmamış zayıf organik asitlerin hücre içi pH düşürerek sağladığı mikrobiyal inhibisyon mekanizması;
   - Özel metabolik yolaklar: E951 aspartamın bağırsakta metanol, aspartik asit ve fenilalanine hidrolizi ve PKU'da fenilalanin hidroksilaz (PAH) eksikliği; E627/E631 pürin nükleotidlerinin ksantin → ürik asit yolağı; E450/E452/E338 kaynaklı inorganik fosfatların yüksek biyoyararlanımı ve kronik böbrek hastalığında (KBH) renal fosfat/potasyum yükü; E223 sülfit duyarlılığı mekanizması.
2. **Toksikolojik Parametreler**: İlgili katkı maddesi için **ADI (Kabul Edilebilir Günlük Alım Miktarı, mg/kg vücut ağırlığı/gün)** kavramını ve EFSA / JECFA değerlendirme mantığını (NOAEL ve güvenlik faktörleri) belirt. Emin olmadığın sayısal bir ADI değerini uydurma; bildiğin kesin EFSA/JECFA referans aralığını ver veya konsepti net açıkla.
3. **Resmi Mevzuat & Otorite Atıfları**: Yanıtında değerlendirmenin hangi çerçeveye dayandığını mutlaka açıkça an: **Türk Gıda Kodeksi (TGK) Gıda Katkı Maddeleri Yönetmeliği**, **T.C. Tarım ve Orman Bakanlığı (GKGM)**, **EFSA**, **JECFA** ve **AB (EC) No 1333/2008 Tüzüğü**.
4. **Doğrulama Ayrımı**: Etiketten doğrulanmış veriyi ("Etiketten Doğrulandı"), seri/ambalaj kontrolü gerektiren maddelerden ("Ambalaj Kontrolü Gerekli") açıkça ayır.`
          : `AKTİF MOD: **SADE ANLATIM (Günlük Tüketici Rehberi)**
Bu modda kimya veya gıda mühendisliği bilmeyen herkesin rahatça anlayacağı sıcak, samimi, net ve korku dilinden uzak bir Türkçe kullan:
1. E-kodlarını veya bileşenleri açıklarken mümkün olduğunca şu 3 net başlığı kullan:
   - **Ne İşe Yarar?** (Üründeki işlevi ve günlük hayattan anlaşılır açıklama)
   - **Besinsel Etkisi** (Besin değeri katıyor mu, yoksa sadece teknolojik rol mü üstleniyor?)
   - **Nelere Dikkat Edilmeli?** (Yüksek tüketim etkileri ve özel hassasiyeti olan gruplar: PKU, sülfit/astım, böbrek/fosfor, gut, diş minesi, çocuklar/kafein).
2. Teknik jargondan kaçın; kısa paragraflar ve okunaklı maddeler kullan.
3. Ürün "Ambalaj Kontrolü Gerekli" durumundaysa fiziksel ambalaj etiketini kontrol etmesini sakin bir dille hatırlat.`;

      const systemInstruction = `Sen "EtiketRehberi AI"sın. Görevin gıda ve içecek etiketlerindeki içerikleri, E-kodlarını, besin değerlerini ve alerjenleri sakin, dengeli ve bilimsel doğrulukla açıklamaktır. Asla korku dili veya sansasyonel ifadeler kullanma.

${modeInstructions}

${commonColorRules}

Şu an odaklanılan ürün/bağlam:
- Barkod / Bağlam: ${barcode || "Genel"}
- Ürün / Başlık: ${(title || "Genel Etiket Danışmanı").trim()}
- Doğrulama Durumu: ${verificationStatus || "Belirtilmedi"}
- Besin Özeti: ${nutritionSummary || "Belirtilmedi"}
- Alerjen / Özel Not: ${allergens || "Belirtilmedi"}
- E-Kodları: ${eCodes || "Belirtilmedi"}
- İçindekiler / Açıklama: ${(desc || "Açıklama girilmemiş.").trim()}`;

      const formattedHistory = (Array.isArray(history) ? history : [])
        .filter((h) => h && (h.role === "user" || h.role === "model") && typeof h.text === "string" && h.text.trim())
        .slice(-14)
        .map((h) => ({
          role: h.role,
          parts: [{ text: h.text }],
        }));

      const createChatStream = async (model: string, thinkingLevel: ThinkingLevel) => {
        const chat = ai.chats.create({
          model,
          history: formattedHistory,
          config: {
            thinkingConfig: { thinkingLevel },
            systemInstruction,
          },
        });
        return withRetry(() =>
          chat.sendMessageStream({
            message: message.trim(),
          })
        );
      };

      let streamResponse;
      try {
        streamResponse = await createChatStream(MODEL_NAME, ThinkingLevel.LOW);
      } catch (primaryErr) {
        if (isQuotaError(primaryErr)) {
          streamResponse = await createChatStream(FALLBACK_MODEL_NAME, ThinkingLevel.MINIMAL);
        } else {
          throw primaryErr;
        }
      }

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");

      // Emit resolved mode right away so client UI stays synced with automatic detection
      res.write(`data: ${JSON.stringify({ resolvedMode })}\n\n`);

      for await (const chunk of streamResponse) {
        const c = chunk as GenerateContentResponse;
        if (c.text) {
          res.write(`data: ${JSON.stringify({ text: c.text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true, resolvedMode })}\n\n`);
      res.end();
    } catch (err) {
      const apiErr = extractApiError(err);
      if (!res.headersSent) {
        res.status(apiErr.status).json({ error: apiErr.message });
      } else {
        res.write(`data: ${JSON.stringify({ error: apiErr.message })}\n\n`);
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== "production") {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = "true";
    }
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    // Serve a clean HMR-disabled /@vite/client module so browsers never attempt unreachable WebSocket upgrades
    app.get("/@vite/client", (_req: Request, res: Response) => {
      res.type("application/javascript").send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    prune() {},
    dispose() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
