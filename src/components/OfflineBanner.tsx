import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:right-auto md:max-w-xs z-40 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#171614] text-[#F7F6F3] text-xs font-medium shadow-lg border border-white/12"
    >
      <WifiOff className="w-4 h-4 text-[#C2A66E] shrink-0" />
      <span>Offline mode — saved rooms remain editable.</span>
    </div>
  );
}
