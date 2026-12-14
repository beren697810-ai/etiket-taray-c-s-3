import React, { useEffect, useState } from "react";
import {
  Bot,
  Check,
  Edit3,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { TRAFFIC_LIGHT_META, TrafficLightLevel } from "../data/etiketData";
import { MAX_DESC_CHARS } from "../data/products";
import { IngredientAnalysis, IngredientItem, ProductRecord } from "../types";
import { BottomSheet } from "./BottomSheet";
import { TrafficLightBadge, TrafficLightLegend } from "./TrafficLightUI";

interface ProductDetailViewProps {
  barcode: string;
  product: ProductRecord;
  onUpdateProduct: (barcode: string, updated: ProductRecord) => void;
  onAskAssistant: (
    question: string,
    focusLabel?: string,
    suggestedQuestions?: string[]
  ) => void;
  onNotify: (text: string, tone?: "success" | "error" | "info") => void;
}

function mapCautionToTrafficLight(level: string): TrafficLightLevel {
  const normalized = level.toLowerCase();
  if (
    normalized === "alerjen" ||
    normalized === "kırmızı" ||
    normalized === "kirmizi" ||
    normalized === "red"
  ) {
    return "red";
  }
  if (
    normalized === "dikkat" ||
    normalized === "sarı" ||
    normalized === "sari" ||
    normalized === "yellow"
  ) {
    return "yellow";
  }
  return "green";
}

export function ProductDetailView({
  barcode,
  product,
  onUpdateProduct,
  onAskAssistant,
  onNotify,
}: ProductDetailViewProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(product.title);
  const [editDesc, setEditDesc] = useState(product.desc);
  const [editError, setEditError] = useState("");

  const [analysis, setAnalysis] = useState<IngredientAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  useEffect(() => {
    setEditTitle(product.title);
    setEditDesc(product.desc);
    setEditOpen(false);
    setEditError("");
  }, [barcode, product.title, product.desc]);

  const fetchIngredientAnalysis = async (titleToAnalyze: string, descToAnalyze: string) => {
    setAnalysisLoading(true);
    setAnalysisError("");
    try {
      const res = await fetch("/api/ai/analyze-ingredients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barcode,
          title: titleToAnalyze,
          desc: descToAnalyze,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "İçerik analizi alınamadı.");
      }
      setAnalysis(data as IngredientAnalysis);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : "İçerik analizi yapılırken bir hata oluştu."
      );
    } finally {
      setAnalysisLoading(false);
    }
  };

  useEffect(() => {
    fetchIngredientAnalysis(product.title, product.desc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barcode, product.title, product.desc]);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = editTitle.trim();
    const cleanedDesc = editDesc.trim();
    if (!cleanedTitle) {
      setEditError("Lütfen ürün adını boş bırakmayın.");
      return;
    }
    onUpdateProduct(barcode, {
      title: cleanedTitle,
      desc: cleanedDesc,
      updatedAt: new Date().toISOString(),
    });
    setEditOpen(false);
    setEditError("");
    onNotify("Ürün bilgileri güncellendi", "success");
  };

  const askAboutIngredient = (item: IngredientItem, askColorReason = false) => {
    const level = mapCautionToTrafficLight(item.cautionLevel);
    const meta = TRAFFIC_LIGHT_META[level];
    const q = askColorReason
      ? `"${item.name}" bileşeni neden ${meta.colorName} (${meta.badgeLabel}) rengini aldı? Ne işe yarar ve kimler dikkat etmeli?`
      : `"${item.name}" maddesi tam olarak nedir, bu üründe neden bulunuyor ve sağlığa etkisi nasıldır?`;
    onAskAssistant(q, item.name, analysis?.suggestedQuestions);
  };

  const askLegend = (lvl?: TrafficLightLevel) => {
    const q = !lvl
      ? `${product.title} sayfasındaki Yeşil, Sarı ve Kırmızı renk kodları ne anlama geliyor?`
      : `${TRAFFIC_LIGHT_META[lvl].colorName} (${TRAFFIC_LIGHT_META[lvl].badgeLabel}) renk kodu neyi ifade eder ve bu üründe hangi bileşenler için kullanılır?`;
    onAskAssistant(q, "Renk Rehberi", analysis?.suggestedQuestions);
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Top Legend Bar: Renk Rehberi (Yeşil • Sarı • Kırmızı) */}
      <TrafficLightLegend onAskLegend={askLegend} />

      {/* Product Summary Card */}
      <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono tabular-nums text-slate-500">
            Barkod: {barcode}
          </span>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="min-h-[36px] px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-xs font-medium text-slate-700 transition-all inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Düzenle
          </button>
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900 leading-snug">{product.title}</h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-600 whitespace-pre-line leading-relaxed select-text">
            {product.desc || "Bu ürün için henüz içindekiler veya açıklama girilmemiş."}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onAskAssistant(
              analysis?.suggestedQuestions?.[0] ||
                `${product.title} içeriğini günlük dille özetler misin?`,
              product.title,
              analysis?.suggestedQuestions
            )
          }
          className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Bot className="w-4 h-4" />
          Bu Ürün Hakkında AI Asistana Sor
        </button>
      </div>

      {/* AI Ingredient Decoder Card */}
      <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              İçeriklerin Anlamları (AI)
            </h3>
            <p className="text-[11px] text-slate-500">
              Renk rozetine veya Sor butonuna dokunup anında sorabilirsiniz
            </p>
          </div>
          <button
            type="button"
            onClick={() => fetchIngredientAnalysis(product.title, product.desc)}
            disabled={analysisLoading}
            aria-label="Analizi yenile"
            className="min-h-[36px] min-w-[36px] rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${analysisLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {analysisLoading && (
          <div className="py-6 space-y-3">
            <div className="h-3.5 bg-slate-100 rounded-full w-3/4 animate-pulse" />
            <div className="h-3.5 bg-slate-100 rounded-full w-full animate-pulse" />
            <div className="h-16 bg-slate-100 rounded-2xl w-full animate-pulse mt-3" />
            <div className="h-16 bg-slate-100 rounded-2xl w-full animate-pulse" />
            <p className="text-xs text-slate-500 text-center pt-1">
              Yapay zeka içerikleri analiz ediyor...
            </p>
          </div>
        )}

        {!analysisLoading && analysisError && (
          <div className="py-4 text-center space-y-3">
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl p-3.5">
              {analysisError}
            </p>
            <button
              type="button"
              onClick={() => fetchIngredientAnalysis(product.title, product.desc)}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-95 text-white text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tekrar Dene
            </button>
          </div>
        )}

        {!analysisLoading && !analysisError && analysis && (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {analysis.summary}
            </p>

            {analysis.allergens && analysis.allergens.length > 0 && (
              <div className="rounded-2xl bg-[#FEF2F2] border border-rose-200/90 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-900">
                    <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0" />
                    Tespit Edilen Alerjenler / Özel Uyarılar
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onAskAssistant(
                        `Tespit edilen alerjen/özel dikkat maddeleri (${analysis.allergens.join(", ")}) kimler için önemlidir?`,
                        "Alerjenler",
                        analysis.suggestedQuestions
                      )
                    }
                    className="min-h-[28px] px-2.5 py-0.5 rounded-full bg-white border border-rose-200 text-rose-900 text-[10px] font-semibold inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-2.5 h-2.5" />
                    Sor
                  </button>
                </div>
                <p className="text-xs text-rose-900 leading-relaxed">
                  {analysis.allergens.join(" · ")}
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              {analysis.ingredients.map((item, idx) => {
                const level = mapCautionToTrafficLight(item.cautionLevel);
                const meta = TRAFFIC_LIGHT_META[level];
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl ${meta.bgClass} ${meta.borderClass} border p-3.5 space-y-2`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs sm:text-sm">
                        <span className="font-semibold text-slate-900">{item.name}</span>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span className="text-xs text-slate-600">{item.category}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <TrafficLightBadge
                          level={level}
                          onClick={() => askAboutIngredient(item, true)}
                        />
                        <button
                          type="button"
                          onClick={() => askAboutIngredient(item, false)}
                          className="min-h-[30px] px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-teal-300 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3" />
                          Sor
                        </button>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white/75 rounded-xl p-2.5">
                      {item.meaning}
                    </p>
                  </div>
                );
              })}
            </div>

            {analysis.usageAndStorage && (
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-900 mb-1">
                  Kullanım ve Saklama Önerisi
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {analysis.usageAndStorage}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Native Bottom Sheet for Editing Product Info */}
      <BottomSheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Ürün Bilgilerini Düzenle"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3.5">
          <div>
            <label htmlFor="edit-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Ürün Adı
            </label>
            <input
              id="edit-title"
              type="text"
              maxLength={150}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
            />
          </div>
          <div>
            <label htmlFor="edit-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              İçindekiler ve Notlar
            </label>
            <textarea
              id="edit-desc"
              rows={5}
              maxLength={MAX_DESC_CHARS}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="İçindekiler listesini veya kullanım notlarını girin..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
            />
            <div className="text-right text-[11px] font-mono tabular-nums text-slate-500 mt-1">
              {editDesc.length} / {MAX_DESC_CHARS} karakter
            </div>
          </div>
          {editError && <p className="text-xs text-rose-600">{editError}</p>}
          <button
            type="submit"
            className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-[0.98] text-white text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Kaydet ve Analizi Yenile
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
