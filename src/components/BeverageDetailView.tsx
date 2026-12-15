import React from "react";
import {
  AlertTriangle,
  Barcode,
  Bot,
  CheckCircle2,
  Info,
  MessageSquare,
  ShieldAlert,
} from "lucide-react";
import {
  BeverageProduct,
  classifyIngredientItem,
  classifyNutritionMetric,
  E_CODE_DICTIONARY,
  getBeverageOverallTrafficLight,
  TRAFFIC_LIGHT_META,
  TrafficLightLevel,
} from "../data/etiketData";
import { TrafficLightBadge, TrafficLightLegend } from "./TrafficLightUI";

interface BeverageDetailViewProps {
  product: BeverageProduct;
  onAskAssistant: (question: string, focusLabel?: string) => void;
}

export function BeverageDetailView({
  product,
  onAskAssistant,
}: BeverageDetailViewProps) {
  const isCheckRequired = product.verificationStatus === "Ambalaj Kontrolü Gerekli";
  const overallTraffic = getBeverageOverallTrafficLight(product);

  const askLegend = (lvl?: TrafficLightLevel) => {
    if (!lvl) {
      onAskAssistant(
        `${product.name} sayfasındaki Yeşil, Sarı ve Kırmızı renk kodları ne anlama geliyor?`,
        "Renk Rehberi"
      );
      return;
    }
    const meta = TRAFFIC_LIGHT_META[lvl];
    onAskAssistant(
      `${meta.colorName} (${meta.badgeLabel}) renk kodu neyi ifade eder ve ${product.name} ürününde neden bu renkler kullanılıyor?`,
      `${meta.colorName} · ${meta.badgeLabel}`
    );
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Top Legend Bar: Renk Rehberi (Yeşil • Sarı • Kırmızı) */}
      <TrafficLightLegend onAskLegend={askLegend} />

      {/* Header & Verification Card */}
      <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {product.category} <span aria-hidden="true">·</span>{" "}
            <span className="font-mono tabular-nums">
              {product.barcode || "Bu listede barkodu bulunmuyor / Doğrulanmadı"}
            </span>
          </span>

          {isCheckRequired ? (
            <TrafficLightBadge
              level="red"
              label={product.verificationStatus}
              showStatusLabel={false}
              onClick={() =>
                onAskAssistant(
                  `${product.name} neden 'Ambalaj Kontrolü Gerekli' olarak Kırmızı (Özel Dikkat) işaretlendi?`,
                  "Ambalaj Kontrolü"
                )
              }
            />
          ) : (
            <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {product.verificationStatus}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 leading-snug">
            {product.name}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <TrafficLightBadge
              level={overallTraffic.level}
              label="Genel Profil"
              onClick={() =>
                onAskAssistant(
                  `${product.name} ürünü genel profil olarak neden ${TRAFFIC_LIGHT_META[overallTraffic.level].colorName} (${TRAFFIC_LIGHT_META[overallTraffic.level].badgeLabel}) rengini aldı?`,
                  "Genel Profil"
                )
              }
            />
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  `${product.name} ürününün genel profilini hem besin hem de etiket açısından özetler misin?`,
                  "Genel Profil"
                )
              }
              className="min-h-[30px] px-2.5 py-1 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer"
            >
              <MessageSquare className="w-3 h-3" />
              Sor
            </button>
          </div>

          {product.variantNote && (
            <p className="text-xs text-slate-600 leading-relaxed">
              {product.variantNote}
            </p>
          )}
        </div>

        {product.verificationNote && (
          <div className="rounded-2xl bg-[#FEF2F2] border border-rose-200/90 p-3 space-y-2">
            <div className="flex items-start gap-2 text-xs text-rose-900 leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
              <span>{product.verificationNote}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  `${product.name} için neden ambalaj kontrolü öneriliyor ve neden Kırmızı (Özel Dikkat) uyarısı görünüyor?`,
                  "Ambalaj Kontrolü"
                )
              }
              className="min-h-[34px] px-3 py-1 rounded-full bg-white border border-rose-200 text-rose-900 text-[11px] font-semibold active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3 h-3" />
              Sor: Neden ambalaj kontrolü?
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() =>
            onAskAssistant(
              product.quickQuestions[0] || `${product.name} içeriğini sade dille özetler misin?`,
              product.name
            )
          }
          className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Bot className="w-4 h-4" />
          Bu Ürün Hakkında AI Asistana Sor
        </button>
      </div>

      {/* Color-Coded Nutrition Summary Card with Inline "Sor" Chips */}
      <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Besin Değerleri Özeti</h3>
            <p className="text-[11px] text-slate-500">
              Baz: {product.servingLabel} · Renk rozetine veya Sor&apos;a dokunun
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAssistant(
                product.quickQuestions[0] ||
                  `${product.name} içindeki şeker ve besin değerleri günlük tüketimde ne ifade ediyor?`,
                "Besin Değerleri"
              )
            }
            className="min-h-[34px] px-3 py-1 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-[11px] font-semibold transition-all inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <MessageSquare className="w-3 h-3" />
            Sor
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {product.nutrition.map((item, idx) => {
            const classified = classifyNutritionMetric(item, product);
            const meta = TRAFFIC_LIGHT_META[classified.level];
            return (
              <div
                key={idx}
                className={`rounded-2xl ${meta.bgClass} ${meta.borderClass} border p-3 flex flex-col justify-between gap-2`}
              >
                <div>
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="text-[11px] font-medium text-slate-600">{item.label}</div>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAssistant(
                          `${product.name} ürününde "${item.label}: ${item.value}" değeri günlük beslenmede ne ifade ediyor?`,
                          `${item.label}: ${item.value}`
                        )
                      }
                      className="min-h-[24px] px-2 py-0.5 rounded-full bg-white/90 border border-slate-200/80 hover:border-teal-300 text-teal-800 text-[10px] font-semibold inline-flex items-center gap-0.5 active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      <MessageSquare className="w-2.5 h-2.5" />
                      Sor
                    </button>
                  </div>
                  <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                    {item.value}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAskAssistant(
                      `${product.name} ürününde "${item.label}: ${item.value}" değeri neden ${meta.colorName} (${meta.badgeLabel}) rengini aldı? (${classified.reason})`,
                      `${item.label} · ${meta.colorName}`
                    )
                  }
                  className={`text-left inline-flex items-center gap-1.5 text-[10px] font-semibold ${meta.textClass} hover:underline cursor-pointer`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`}
                    aria-hidden="true"
                  />
                  {meta.badgeLabel}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Allergens & Practical Precautions Card */}
      <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Alerjenler &amp; Dikkat Edilecek Noktalar
          </h3>
        </div>

        {(() => {
          const allergenText = product.allergens.join(" · ");
          const lower = allergenText.toLowerCase();
          const allergenLevel: TrafficLightLevel =
            lower.includes("fenilalanin") ||
            lower.includes("kontrol edilmeli") ||
            lower.includes("sülfit")
              ? "red"
              : lower.includes("laktoz") ||
                lower.includes("süt") ||
                lower.includes("soya") ||
                lower.includes("gluten") ||
                lower.includes("fındık") ||
                lower.includes("fıstı") ||
                lower.includes("yumurta")
              ? "yellow"
              : "green";
          const meta = TRAFFIC_LIGHT_META[allergenLevel];

          return (
            <div
              className={`w-full rounded-2xl ${meta.bgClass} ${meta.borderClass} border p-3 space-y-2`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`flex items-center gap-1.5 text-xs font-semibold ${meta.textClass}`}>
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Alerjen Bilgisi
                </div>
                <div className="flex items-center gap-1.5">
                  <TrafficLightBadge
                    level={allergenLevel}
                    onClick={() =>
                      onAskAssistant(
                        `${product.name} için alerjen bilgisi ("${allergenText}") neden ${meta.colorName} (${meta.badgeLabel}) olarak işaretlendi?`,
                        "Alerjen Bilgisi"
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onAskAssistant(
                        `${product.name} alerjen bilgisi ("${allergenText}") kimler için dikkat gerektirir?`,
                        "Alerjen Bilgisi"
                      )
                    }
                    className="min-h-[30px] px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-teal-300 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Sor
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">{allergenText}</p>
            </div>
          );
        })()}

        <div className="divide-y divide-slate-100">
          {product.precautions.map((note, idx) => (
            <div key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed flex-1">{note}</p>
              <button
                type="button"
                onClick={() =>
                  onAskAssistant(
                    `Şu uyarıyı daha sade açıklar mısın: "${note}"`,
                    "Dikkat Noktası"
                  )
                }
                className="min-h-[30px] px-2.5 py-1 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
              >
                <MessageSquare className="w-3 h-3" />
                Sor
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Color-Coded Ingredients List with Inline "Sor" Chips */}
      <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">İçindekiler Listesi</h3>
            <p className="text-[11px] text-slate-500">
              Her bileşen için renk rozetine veya &ldquo;Sor&rdquo; butonuna dokunun
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAssistant(
                `${product.name} içindekiler listesindeki tüm maddeleri günlük dille özetler misin?`,
                "İçindekiler"
              )
            }
            className="min-h-[34px] px-3 py-1 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-[11px] font-semibold transition-all inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <MessageSquare className="w-3 h-3" />
            Tümünü Sor
          </button>
        </div>

        <div className="space-y-2">
          {product.ingredients.map((ing, idx) => {
            const classified = classifyIngredientItem(ing, product);
            const meta = TRAFFIC_LIGHT_META[classified.level];
            return (
              <div
                key={idx}
                className={`rounded-2xl ${meta.bgClass} ${meta.borderClass} border px-3 py-2 flex items-center justify-between gap-2`}
              >
                <button
                  type="button"
                  onClick={() =>
                    onAskAssistant(
                      `${product.name} içindeki "${ing}" bileşeni neden ${meta.colorName} (${meta.badgeLabel}) rengini aldı?`,
                      ing
                    )
                  }
                  className="flex-1 min-w-0 text-left flex items-center gap-2 cursor-pointer active:scale-[0.99] transition-transform"
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotClass}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className={`text-xs font-semibold leading-snug ${meta.textClass}`}>
                      {ing}
                    </div>
                    <div className="text-[10px] text-slate-600">{meta.badgeLabel}</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onAskAssistant(
                      `${product.name} içindeki "${ing}" maddesi ne işe yarar ve neden kullanılıyor?`,
                      ing
                    )
                  }
                  className="min-h-[30px] px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50/70 active:scale-95 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
                >
                  <MessageSquare className="w-3 h-3" />
                  Sor
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive E-Code Cards (3-Part Structure + Traffic Light Badge + Inline Sor) */}
      <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            E Kodları &amp; Katkı Maddesi Açıklamaları
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Renk rozetine veya Sor butonuna dokunarak asistana anında sorabilirsiniz
          </p>
        </div>

        {product.eCodes.length === 0 ? (
          <div className="rounded-2xl bg-[#ECFDF5] border border-emerald-200/90 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                <Info className="w-4 h-4 text-[#10B981] shrink-0" />
                Bu üründe etiket üzerinde belirtilmiş E-kodu bulunmuyor.
              </div>
              <TrafficLightBadge level="green" showStatusLabel={true} />
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  `${product.name} ürününde hiç E-kodu olmadan nasıl koruma veya lezzet sağlanıyor?`,
                  "E-Kodsuz Ürün"
                )
              }
              className="min-h-[34px] px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-900 text-[11px] font-semibold active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3 h-3" />
              Sor
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {product.eCodes.map((code) => {
              const info = E_CODE_DICTIONARY[code];
              if (!info) return null;
              const meta = TRAFFIC_LIGHT_META[info.trafficLight];
              return (
                <div
                  key={code}
                  className={`rounded-2xl ${meta.bgClass} ${meta.borderClass} border p-3.5 space-y-2.5`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          <span className="font-mono">{info.code}</span> · {info.name}
                        </div>
                        <div className="text-[11px] text-slate-600">{info.group}</div>
                      </div>
                      <TrafficLightBadge
                        level={info.trafficLight}
                        onClick={() =>
                          onAskAssistant(
                            `${product.name} içindeki ${info.code} (${info.name}) neden ${meta.colorName} (${meta.badgeLabel}) rengini aldı?`,
                            `${info.code} · ${meta.colorName}`
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAssistant(
                          `${product.name} içindeki ${info.code} (${info.name}) nedir, besinsel etkisi var mı ve kimler dikkat etmeli?`,
                          `${info.code} · ${info.name}`
                        )
                      }
                      className="min-h-[34px] px-3 py-1 rounded-full bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50/60 active:scale-95 text-teal-800 text-[11px] font-semibold transition-all inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" />
                      Sor
                    </button>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed bg-white/75 rounded-xl p-2.5">
                    <p>
                      <strong className="text-slate-900">Ne İşe Yarar?</strong> {info.whatItDoes}
                    </p>
                    <p>
                      <strong className="text-slate-900">Besinsel Etkisi:</strong>{" "}
                      {info.nutritionalImpact}
                    </p>
                    <p>
                      <strong className="text-slate-900">Nelere Dikkat Edilmeli?</strong>{" "}
                      {info.whatToWatchOutFor}
                    </p>
                    {info.comparisonNote && (
                      <p className="text-teal-900 bg-teal-50/80 rounded-xl px-2.5 py-2 mt-1">
                        <strong>Karşılaştırma:</strong> {info.comparisonNote}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pack Volumes & EAN-13 Barcodes (Merged Non-Destructively) */}
      {product.packVariants && product.packVariants.length > 0 && (
        <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Barcode className="w-4 h-4 text-teal-700 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Ambalaj Seçenekleri &amp; Barkodlar
                </h3>
                <p className="text-[11px] text-slate-500">
                  Doğrulanmış barkodlardan herhangi biri okutulduğunda bu ürün açılır
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  `${product.name} ürününün farklı ambalaj hacimlerinde içerik veya besin değerleri değişir mi?`,
                  "Ambalaj & Barkodlar"
                )
              }
              className="min-h-[30px] px-2.5 py-1 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
            >
              <MessageSquare className="w-3 h-3" />
              Sor
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {product.packVariants.map((variant, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-slate-50/80 border border-slate-200/70 px-3 py-2 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-slate-800 shrink-0">
                  {variant.volume}
                </span>
                <div className="flex flex-wrap items-center justify-end gap-1">
                  {variant.barcodes.length > 0 ? (
                    variant.barcodes.map((bc) => (
                      <span
                        key={bc}
                        className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono tabular-nums text-slate-700"
                      >
                        {bc}
                      </span>
                    ))
                  ) : (
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200/80 text-[11px] text-slate-500">
                      Bu listede barkodu bulunmuyor / Doğrulanmadı
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Additional Batch E-Codes & Physical Label Verification Notes */}
      {((product.additionalECodes && product.additionalECodes.length > 0) ||
        (product.additionalNotes && product.additionalNotes.length > 0)) && (
        <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Ek Parti E-Kodları &amp; Etiket Doğrulama Notları
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Üretim partisine veya çeşide göre değişebilen ek bilgiler
            </p>
          </div>

          {product.additionalECodes && product.additionalECodes.length > 0 && (
            <div className="space-y-2.5">
              {product.additionalECodes.map((code) => {
                const info = E_CODE_DICTIONARY[code];
                if (!info) return null;
                const meta = TRAFFIC_LIGHT_META[info.trafficLight];
                return (
                  <div
                    key={code}
                    className={`rounded-2xl ${meta.bgClass} ${meta.borderClass} border p-3 space-y-2`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="text-xs sm:text-sm font-bold text-slate-900">
                          <span className="font-mono">{info.code}</span> · {info.name}
                        </div>
                        <TrafficLightBadge
                          level={info.trafficLight}
                          onClick={() =>
                            onAskAssistant(
                              `${product.name} ürününde parti bazlı görülebilen ${info.code} (${info.name}) neden ${meta.colorName} (${meta.badgeLabel}) rengini aldı?`,
                              `${info.code} · ${meta.colorName}`
                            )
                          }
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAskAssistant(
                            `${product.name} ürününde bazı serilerde bulunabilen ${info.code} (${info.name}) ne işe yarar?`,
                            `${info.code} · ${info.name}`
                          )
                        }
                        className="min-h-[30px] px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-teal-300 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer shrink-0"
                      >
                        <MessageSquare className="w-3 h-3" />
                        Sor
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed bg-white/75 rounded-xl p-2">
                      {info.whatItDoes} {info.whatToWatchOutFor}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {product.additionalNotes && product.additionalNotes.length > 0 && (
            <div className="divide-y divide-slate-100">
              {product.additionalNotes.map((note, idx) => (
                <div
                  key={idx}
                  className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-2"
                >
                  <p className="text-xs text-slate-700 leading-relaxed flex-1">
                    {note}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onAskAssistant(
                        `Bu ek etiket notunu biraz daha açar mısın: "${note}"`,
                        "Etiket Doğrulama"
                      )
                    }
                    className="min-h-[28px] px-2.5 py-0.5 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Sor
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3-Tier Label Verification Breakdown & Nutritional Benefits */}
      {(product.verificationBreakdown || product.nutritionalBenefits || product.sourceNote) && (
        <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Etiket Doğrulama Ayrımı &amp; Besinsel Notlar
              </h3>
              <p className="text-[11px] text-slate-500">
                Doğrulanmış, çeşide bağlı ve olası içerik ayrımı
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  `${product.name} ürününde hangi içerikler doğrudan etiketten doğrulandı, hangileri çeşide bağlı veya olası katkı olarak belirtiliyor?`,
                  "Etiket Doğrulama Ayrımı"
                )
              }
              className="min-h-[30px] px-2.5 py-1 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
            >
              <MessageSquare className="w-3 h-3" />
              Sor
            </button>
          </div>

          {product.verificationBreakdown && (
            <div className="space-y-2 text-xs leading-relaxed">
              <div className="rounded-2xl bg-[#ECFDF5] border border-emerald-200/90 p-3">
                <span className="font-semibold text-emerald-900 block mb-0.5">
                  Etikette Doğrulanmış İçerikler
                </span>
                <span className="text-slate-700">{product.verificationBreakdown.verified}</span>
              </div>
              <div className="rounded-2xl bg-[#FFFBEB] border border-amber-200/90 p-3">
                <span className="font-semibold text-amber-900 block mb-0.5">
                  Ürün Çeşidine Bağlı İçerikler
                </span>
                <span className="text-slate-700">
                  {product.verificationBreakdown.variantDependent}
                </span>
              </div>
              <div className="rounded-2xl bg-[#FEF2F2] border border-rose-200/90 p-3">
                <span className="font-semibold text-rose-900 block mb-0.5">
                  Henüz Doğrulanmamış Olası Katkılar / Ambalaj Kontrolü
                </span>
                <span className="text-slate-700">
                  {product.verificationBreakdown.unverifiedPossible}
                </span>
              </div>
            </div>
          )}

          {product.nutritionalBenefits && (
            <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-3 text-xs text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Besinsel Faydaları:</strong>{" "}
              {product.nutritionalBenefits}
            </div>
          )}

          {product.sourceNote && (
            <p className="text-[11px] text-slate-500">
              Kaynak: {product.sourceNote}
            </p>
          )}
        </div>
      )}

      {/* Quick Suggested Questions */}
      {product.quickQuestions.length > 0 && (
        <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-900">
            Tek Dokunuşla Asistana Sor
          </h3>
          <div className="space-y-2">
            {product.quickQuestions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onAskAssistant(q, product.name)}
                className="w-full min-h-[42px] text-left px-3.5 py-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 hover:bg-teal-50/70 hover:border-teal-300 active:scale-[0.98] text-xs font-medium text-slate-800 transition-all flex items-center justify-between gap-2 cursor-pointer"
              >
                <span>{q}</span>
                <MessageSquare className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
