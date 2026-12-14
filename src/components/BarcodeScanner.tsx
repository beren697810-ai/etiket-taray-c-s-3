import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import {
  Camera,
  CameraOff,
  ImageUp,
  Keyboard,
  ListChecks,
  RefreshCw,
  ScanBarcode,
} from "lucide-react";

interface BarcodeScannerProps {
  onBarcodeDetected: (code: string) => void;
  onOpenQuickPicker: () => void;
}

export function BarcodeScanner({
  onBarcodeDetected,
  onOpenQuickPicker,
}: BarcodeScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasDetectedRef = useRef(false);

  const [cameraState, setCameraState] = useState<
    "idle" | "starting" | "active" | "error" | "paused"
  >("idle");
  const [cameraError, setCameraError] = useState<string>("");
  const [manualCode, setManualCode] = useState<string>("");
  const [fileError, setFileError] = useState<string>("");

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
      } catch {
        // Ignore stop errors when already stopped
      }
    }
  };

  const startScanner = async () => {
    hasDetectedRef.current = false;
    setCameraState("starting");
    setCameraError("");
    setFileError("");

    await stopScanner();

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraState("error");
      setCameraError(
        "Bu tarayıcıda canlı kamera erişimi desteklenmiyor. Fotoğraf yükleyebilir veya hazır ürün seçiciyi kullanabilirsiniz."
      );
      return;
    }

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-reader-container");
      }

      await scannerRef.current.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 240, height: 120 },
        },
        async (decodedText) => {
          const cleaned = decodedText.trim();
          if (!cleaned || hasDetectedRef.current) return;
          hasDetectedRef.current = true;
          await stopScanner();
          setCameraState("paused");
          onBarcodeDetected(cleaned);
        },
        () => {}
      );

      setCameraState("active");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setCameraState("error");
      setCameraError(
        msg.toLowerCase().includes("permission") ||
          msg.toLowerCase().includes("notallowed")
          ? "Kamera izni verilmedi. Fotoğraf yükleyebilir veya hazır ürün seçiciyle anında deneyebilirsiniz."
          : "Kamera şu anda kullanılamıyor. Fotoğraf yükleyebilir, barkod yazabilir veya hazır ürün seçiciyi kullanabilirsiniz."
      );
    }
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    await stopScanner();
    onBarcodeDetected(cleaned);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError("");

    try {
      await stopScanner();
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-reader-container");
      }
      const decodedText = await scannerRef.current.scanFile(file, false);
      const cleaned = decodedText.trim();
      if (cleaned) {
        onBarcodeDetected(cleaned);
      }
    } catch {
      setFileError(
        "Seçilen fotoğrafta okunabilir barkod bulunamadı. Hazır ürün seçiciyi de kullanabilirsiniz."
      );
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Ürün Okut (Kamera / Barkod)
          </h2>
          <p className="text-[11px] text-slate-500">
            Canlı kamera, fotoğraf yükleme veya hazır ürün simülasyonu
          </p>
        </div>

        {cameraState === "active" && (
          <button
            type="button"
            onClick={async () => {
              await stopScanner();
              setCameraState("paused");
            }}
            className="min-h-[34px] px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-xs font-medium text-slate-700 transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CameraOff className="w-3.5 h-3.5" />
            Durdur
          </button>
        )}
      </div>

      {/* Camera Viewfinder */}
      <div className="relative rounded-[18px] overflow-hidden bg-slate-900 min-h-[168px] flex items-center justify-center">
        <div id="qr-reader-container" className="w-full" />

        {cameraState === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-100 p-4 text-center space-y-2.5">
            <Camera className="w-7 h-7 text-teal-300" />
            <p className="text-xs text-slate-300 max-w-[260px] leading-relaxed">
              Kamerayı başlatarak barkod okutabilir veya alttaki seçeneklerle hemen ürün seçebilirsiniz.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={startScanner}
                className="min-h-[40px] px-4 py-2 rounded-2xl bg-teal-600 hover:bg-teal-500 active:scale-95 text-white text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Kamerayı Aç
              </button>
              <button
                type="button"
                onClick={onOpenQuickPicker}
                className="min-h-[40px] px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ListChecks className="w-3.5 h-3.5" />
                Hazır Ürün Seçici
              </button>
            </div>
          </div>
        )}

        {cameraState === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-slate-200 p-4 text-center">
            <Camera className="w-6 h-6 text-teal-400 mb-2" />
            <p className="text-xs font-medium">Kamera açılıyor...</p>
          </div>
        )}

        {cameraState === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-slate-200 p-4 text-center space-y-2.5">
            <p className="text-xs text-slate-300">Kamera duraklatıldı</p>
            <button
              type="button"
              onClick={startScanner}
              className="min-h-[40px] px-4 py-2 rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-95 text-white text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Kamerayı Başlat
            </button>
          </div>
        )}

        {cameraState === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-100 p-4 text-center space-y-2.5">
            <CameraOff className="w-6 h-6 text-amber-400" />
            <p className="text-[11px] text-slate-300 leading-relaxed max-w-[270px]">
              {cameraError}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={startScanner}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-xs font-medium transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Tekrar Dene
              </button>
              <button
                type="button"
                onClick={onOpenQuickPicker}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 active:scale-95 text-white text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ListChecks className="w-3.5 h-3.5" />
                Hazır Ürün Seç
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manual Barcode Input */}
      <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Keyboard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            inputMode="numeric"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Barkod numarası yazın..."
            aria-label="Barkod numarası"
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-xs sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600 focus:bg-white transition-colors"
          />
        </div>
        <button
          type="submit"
          disabled={!manualCode.trim()}
          className="min-h-[42px] px-4 py-2 rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-95 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <ScanBarcode className="w-4 h-4" />
          Aç
        </button>
      </form>

      {/* Photo Upload & Quick Simulation Row */}
      <div className="flex items-center justify-between gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
          id="barcode-file-upload"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 active:scale-95 text-slate-700 text-xs font-medium transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <ImageUp className="w-3.5 h-3.5 text-slate-600" />
          Fotoğraf Yükle
        </button>

        <button
          type="button"
          onClick={onOpenQuickPicker}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 active:scale-95 text-teal-800 text-xs font-semibold transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <ListChecks className="w-3.5 h-3.5" />
          Hazır Ürün Seçici
        </button>
      </div>

      {fileError && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {fileError}
        </p>
      )}
    </div>
  );
}
