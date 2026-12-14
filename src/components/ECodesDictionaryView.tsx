import React, { useMemo, useState } from "react";
import { MessageSquare, Search } from "lucide-react";
import {
  E_CODE_DICTIONARY,
  ECodeGroup,
  ECodeInfo,
  TRAFFIC_LIGHT_META,
  TrafficLightLevel,
} from "../data/etiketData";
import { TrafficLightBadge } from "./TrafficLightUI";

interface ECodesDictionaryViewProps {
  onAskAboutECode: (info: ECodeInfo, askColorReason?: boolean) => void;
}

const GROUPS: Array<"Tümü" | ECodeGroup> = [
  "Tümü",
  "Tatlandırıcılar",
  "Asitlik Düzenleyiciler",
  "Koruyucular",
  "Renklendiriciler",
  "Kıvam & Stabilizörler",
  "Emülgatör & Diğer",
];

const COLOR_FILTERS: Array<{
  id: "all" | TrafficLightLevel;
  label: string;
  dotClass?: string;
}> = [
  { id: "all", label: "Tüm Renkler" },
  { id: "green", label: "Genel Güvenli", dotClass: "bg-[#10B981]" },
  { id: "yellow", label: "Miktar / Hassasiyet", dotClass: "bg-[#F59E0B]" },
  { id: "red", label: "Özel Dikkat", dotClass: "bg-[#EF4444]" },
];

export function ECodesDictionaryView({
  onAskAboutECode,
}: ECodesDictionaryViewProps) {
  const [query, setQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<"Tümü" | ECodeGroup>("Tümü");
  const [selectedColor, setSelectedColor] = useState<"all" | TrafficLightLevel>("all");

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(E_CODE_DICTIONARY).filter((item) => {
      if (selectedGroup !== "Tümü" && item.group !== selectedGroup) {
        return false;
      }
      if (selectedColor !== "all" && item.trafficLight !== selectedColor) {
        return false;
      }
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.whatItDoes.toLowerCase().includes(q) ||
        item.whatToWatchOutFor.toLowerCase().includes(q)
      );
    });
  }, [query, selectedGroup, selectedColor]);

  return (
    <div className="space-y-3.5 pb-20">
      <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">E Kodları Sözlüğü</h2>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            Bir üründe E-kodu olması tek başına zararlı olduğu anlamına gelmez; renk rozetleri yasal kullanım limitlerini ve özel sağlık hassasiyetlerini gösterir.
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="E-kodu veya madde ara (örn. E951, E202, lesitin)..."
            aria-label="E-kodları sözlüğünde ara"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
          />
        </div>

        {/* Traffic-Light Color Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {COLOR_FILTERS.map((cf) => {
            const active = selectedColor === cf.id;
            return (
              <button
                key={cf.id}
                type="button"
                onClick={() => setSelectedColor(cf.id)}
                className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 active:scale-95 transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
                  active
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {cf.dotClass && (
                  <span className={`w-2 h-2 rounded-full ${cf.dotClass}`} aria-hidden="true" />
                )}
                {cf.label}
              </button>
            );
          })}
        </div>

        {/* Group Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {GROUPS.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedGroup(group)}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 active:scale-95 transition-all cursor-pointer ${
                selectedGroup === group
                  ? "bg-teal-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
              }`}
            >
              {group}
            </button>
          ))}
        </div>

        <div className="text-[11px] text-slate-500 tabular-nums">
          {entries.length} katkı maddesi gösteriliyor · Renk rozetine dokunup nedenini AI&apos;a sorabilirsiniz
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="bg-white rounded-[22px] border border-slate-200/80 p-8 text-center text-xs text-slate-500">
          Aramanızla eşleşen E-kodu bulunamadı.
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((info) => {
            const meta = TRAFFIC_LIGHT_META[info.trafficLight];
            return (
              <div
                key={info.code}
                className={`rounded-[22px] ${meta.bgClass} ${meta.borderClass} border shadow-xs p-4 space-y-2.5`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        <span className="font-mono">{info.code}</span> · {info.name}
                      </h3>
                      <div className="text-[11px] text-slate-600">{info.group}</div>
                    </div>
                    <TrafficLightBadge
                      level={info.trafficLight}
                      onClick={() => onAskAboutECode(info, true)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onAskAboutECode(info, false)}
                    className="min-h-[34px] px-3 py-1 rounded-full bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50/70 active:scale-95 text-teal-800 text-[11px] font-semibold transition-all inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Sor
                  </button>
                </div>

                <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed bg-white/80 rounded-2xl p-3">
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
                    <p className="text-teal-900 bg-teal-50/80 rounded-xl px-3 py-2 mt-1">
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
  );
}
