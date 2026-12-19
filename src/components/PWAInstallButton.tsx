import { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4E5B4C] text-white font-medium hover:bg-[#3F4A3D] active:scale-[0.98] transition whitespace-nowrap shrink-0 ${
          compact ? "min-h-[38px] px-3 text-xs" : "min-h-[44px] px-4 text-xs sm:text-sm"
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install</span>
      </button>
    );
  }

  // Show guided home-screen install trigger on iOS Safari (or anywhere users want to install)
  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        aria-label="Install interkraft app"
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-[#171614]/15 text-[#171614] font-medium hover:border-[#171614]/35 active:scale-[0.98] transition whitespace-nowrap shrink-0 ${
          compact ? "min-h-[38px] px-2.5 text-xs" : "min-h-[44px] px-3.5 text-xs"
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={compact ? "hidden sm:inline" : ""}>Install App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171614]/45 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Install interkraft"
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#F7F6F3] border border-[#171614]/12 shadow-2xl p-6 pb-8 sm:pb-6 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-[#171614]/20 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-editorial text-2xl text-[#171614] leading-tight">
                  Add interkraft to Home Screen
                </h3>
                <p className="text-xs text-[#696660] mt-1">
                  Launch full-screen with offline sample rooms & quick camera access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#696660] hover:text-[#171614]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-[#171614]">
                <li className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-[#171614]/8">
                  <Share className="w-4 h-4 text-[#4E5B4C] shrink-0" />
                  <span>1. Tap <strong>Share</strong> in Safari&apos;s toolbar.</span>
                </li>
                <li className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-[#171614]/8">
                  <Download className="w-4 h-4 text-[#4E5B4C] shrink-0" />
                  <span>2. Choose <strong>Add to Home Screen</strong>.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-[#171614]">
                <li className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-[#171614]/8">
                  <Download className="w-4 h-4 text-[#4E5B4C] shrink-0" />
                  <span>Open your browser menu and tap <strong>Install app</strong> or <strong>Add to Home Screen</strong>.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[48px] rounded-2xl bg-[#171614] text-white text-sm font-medium hover:bg-[#2E2D2A] active:scale-[0.98] transition"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
