import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Maximize2, Minimize2, X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  resizable?: boolean;
  allowBackgroundScroll?: boolean;
  children: React.ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  resizable = false,
  allowBackgroundScroll = false,
  children,
}: BottomSheetProps) {
  const [expanded, setExpanded] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const dragStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setExpanded(false);
      setDragOffsetY(0);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizable) return;
    dragStartYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = e.clientY - dragStartYRef.current;
    // Clamp visual feedback during drag
    setDragOffsetY(Math.max(-140, Math.min(180, delta)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = e.clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if not captured
    }
    setDragOffsetY(0);

    if (delta < -48) {
      setExpanded(true);
    } else if (delta > 110) {
      if (expanded) {
        setExpanded(false);
      } else {
        onClose();
      }
    } else if (delta > 48 && expanded) {
      setExpanded(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-50 flex items-end justify-center ${
            allowBackgroundScroll ? "pointer-events-none" : ""
          }`}
        >
          {!allowBackgroundScroll && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onClose}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            />
          )}

          <motion.div
            role="dialog"
            aria-modal={!allowBackgroundScroll}
            aria-label={title || "Panel"}
            initial={{ y: "100%" }}
            animate={{ y: dragOffsetY > 0 ? dragOffsetY : 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-auto relative z-10 w-full max-w-[430px] flex flex-col rounded-t-[24px] bg-white shadow-[0_-12px_40px_-8px_rgba(15,23,42,0.22)] border-t border-slate-200/90 pb-[env(safe-area-inset-bottom)] transition-[height,max-height] duration-200 ${
              resizable
                ? expanded
                  ? "h-[88dvh] max-h-[88dvh]"
                  : "h-[58dvh] max-h-[58dvh]"
                : "max-h-[86dvh]"
            }`}
          >
            {/* Drag Handle */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`pt-2.5 pb-1.5 flex flex-col items-center justify-center shrink-0 select-none ${
                resizable ? "cursor-grab active:cursor-grabbing touch-none" : ""
              }`}
            >
              <div className="w-11 h-1.5 rounded-full bg-slate-300" />
            </div>

            {title && (
              <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                  {title}
                </h3>
                <div className="flex items-center gap-1.5 shrink-0">
                  {resizable && (
                    <button
                      type="button"
                      onClick={() => setExpanded((prev) => !prev)}
                      aria-label={expanded ? "Paneli küçült" : "Paneli büyüt"}
                      title={expanded ? "Yarı ekrana küçült" : "Tam boya büyüt"}
                      className="min-h-[38px] min-w-[38px] rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-600 flex items-center justify-center transition-all cursor-pointer"
                    >
                      {expanded ? (
                        <Minimize2 className="w-4 h-4" />
                      ) : (
                        <Maximize2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Kapat"
                    className="min-h-[38px] min-w-[38px] rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-600 flex items-center justify-center transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0 flex flex-col px-5 py-3 overflow-y-auto no-scrollbar">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
