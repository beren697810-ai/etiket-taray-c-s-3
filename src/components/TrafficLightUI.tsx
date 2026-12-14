import React from "react";
import { Info, MessageSquare } from "lucide-react";
import { TRAFFIC_LIGHT_META, TrafficLightLevel } from "../data/etiketData";

interface TrafficLightBadgeProps {
  level: TrafficLightLevel;
  label?: string;
  showStatusLabel?: boolean;
  onClick?: () => void;
  title?: string;
  size?: "sm" | "md";
}

export function TrafficLightBadge({
  level,
  label,
  showStatusLabel = true,
  onClick,
  title,
  size = "sm",
}: TrafficLightBadgeProps) {
  const meta = TRAFFIC_LIGHT_META[level];
  const baseClasses = `${meta.bgClass} ${meta.borderClass} ${meta.textClass} border rounded-full inline-flex items-center gap-1.5 font-semibold transition-all select-none ${
    size === "md"
      ? "min-h-[38px] px-3 py-1.5 text-xs"
      : "min-h-[30px] px-2.5 py-1 text-[11px]"
  }`;

  const content = (
    <>
      <span
        className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`}
        aria-hidden="true"
      />
      {label && <span className="truncate">{label}</span>}
      {label && showStatusLabel && (
        <span aria-hidden="true" className="opacity-45">
          ·
        </span>
      )}
      {showStatusLabel && <span className="whitespace-nowrap">{meta.badgeLabel}</span>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title || "Neden bu rengi aldığını AI asistana sor"}
        aria-label={`${label ? `${label} - ` : ""}${meta.badgeLabel}. Neden bu rengi aldığını AI asistana sor`}
        className={`${baseClasses} hover:brightness-95 active:scale-95 cursor-pointer`}
      >
        {content}
      </button>
    );
  }

  return (
    <span className={baseClasses} title={title}>
      {content}
    </span>
  );
}

interface TrafficLightLegendProps {
  onAskLegend?: (level?: TrafficLightLevel) => void;
}

export function TrafficLightLegend({ onAskLegend }: TrafficLightLegendProps) {
  const levels: TrafficLightLevel[] = ["green", "yellow", "red"];

  return (
    <section
      aria-label="Renk Rehberi"
      className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-3.5 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-teal-700 shrink-0" />
          <h3 className="text-xs font-bold text-slate-900">
            Renk Rehberi (Yeşil • Sarı • Kırmızı)
          </h3>
        </div>
        {onAskLegend && (
          <button
            type="button"
            onClick={() => onAskLegend()}
            className="min-h-[28px] px-2.5 py-0.5 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
          >
            <MessageSquare className="w-3 h-3" />
            Nasıl Okunur?
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {levels.map((lvl) => {
          const meta = TRAFFIC_LIGHT_META[lvl];
          return (
            <TrafficLightBadge
              key={lvl}
              level={lvl}
              label={meta.colorName}
              onClick={onAskLegend ? () => onAskLegend(lvl) : undefined}
            />
          );
        })}
      </div>

      <p className="text-[11px] text-slate-600 leading-relaxed">
        Sarı ve Kırmızı renkler otomatik olarak &ldquo;zararlı/toksik&rdquo; anlamına gelmez; yasal kullanım limitlerini, yüksek ilave şekeri (&gt;8 g/100 mL) veya özel sağlık hassasiyetlerini gösterir. Herhangi bir renkli rozete dokunup nedenini AI asistana sorabilirsiniz.
      </p>
    </section>
  );
}
