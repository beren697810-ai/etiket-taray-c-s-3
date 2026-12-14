import React, { useState } from "react";
import { Download, Share, Smartphone } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { BottomSheet } from "./BottomSheet";

interface PWAInstallButtonProps {
  variant?: "compact" | "card";
  onInstalled?: () => void;
}

export function PWAInstallButton({
  variant = "compact",
  onInstalled,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok && onInstalled) {
        onInstalled();
      }
      return;
    }
    setShowIOSGuide(true);
  };

  // In compact header mode, only render if directly installable or on iOS
  if (variant === "compact" && !isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === "compact" ? (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[36px] px-3 py-1.5 rounded-full bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-xs font-semibold transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Yükle
        </button>
      ) : (
        <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-900">
                Uygulamayı Ana Ekrana Ekle
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Tarayıcı çubuğu olmadan tam ekran mobil uygulama gibi kullanın ve kayıtlı ürünlere çevrimdışı erişin.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClick}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-[0.98] text-white text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {isInstallable ? "Ana Ekrana Yükle" : "Kurulum Adımlarını Gör"}
          </button>
        </div>
      )}

      <BottomSheet
        open={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title="Ana Ekrana Ekleme Rehberi"
      >
        <div className="space-y-4">
          {isIOS ? (
            <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
              <p>
                iPhone veya iPad cihazınızda uygulamayı tam ekran yüklemek için Safari üzerinden şu adımları izleyin:
              </p>
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2 text-xs sm:text-sm">
                <p className="flex items-center gap-2 font-medium text-slate-900">
                  <Share className="w-4 h-4 text-teal-700 shrink-0" />
                  1. Alt veya üst araç çubuğundaki Paylaş simgesine dokunun.
                </p>
                <p className="font-medium text-slate-900">
                  2. Açılan menüden &ldquo;Ana Ekrana Ekle&rdquo; seçeneğine dokunun.
                </p>
                <p className="font-medium text-slate-900">
                  3. Sağ üstteki &ldquo;Ekle&rdquo; butonuna basarak kurulumu tamamlayın.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
              <p>
                Tarayıcınızın adres çubuğundaki <strong>Yükle</strong> simgesine veya tarayıcı menüsündeki <strong>&ldquo;Ana ekrana ekle / Uygulamayı yükle&rdquo;</strong> seçeneğine dokunarak cihazınıza kurabilirsiniz.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="w-full min-h-[44px] rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-sm font-semibold transition-all cursor-pointer"
          >
            Anladım
          </button>
        </div>
      </BottomSheet>
    </>
  );
}
