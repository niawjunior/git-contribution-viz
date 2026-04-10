"use client";

import { useEffect } from "react";
import { useCityStore } from "@/lib/store";

export function AchievementToast() {
  const toastQueue = useCityStore((s) => s.toastQueue);
  const dismissToast = useCityStore((s) => s.dismissToast);

  // Auto-dismiss after 4 seconds
  useEffect(() => {
    if (toastQueue.length === 0) return;

    const timers = toastQueue.map((toast) => {
      const remaining = Math.max(0, 4000 - (Date.now() - toast.timestamp));
      return setTimeout(() => dismissToast(toast.id), remaining);
    });

    return () => timers.forEach(clearTimeout);
  }, [toastQueue, dismissToast]);

  if (toastQueue.length === 0) return null;

  return (
    <div className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-auto z-50 flex flex-col gap-2">
      {toastQueue.slice(0, 3).map((toast, index) => (
        <div
          key={toast.id}
          className="animate-slide-in-down bg-gradient-to-r from-amber-900/90 to-amber-800/80 backdrop-blur-md border border-amber-500/40 rounded-lg px-5 py-3 min-w-[280px] shadow-lg shadow-amber-500/20"
          style={{
            animationDelay: `${index * 100}ms`,
          }}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">{toast.icon}</span>
            <div>
              <div className="text-amber-300 text-xs font-bold tracking-wider">
                ACHIEVEMENT UNLOCKED
              </div>
              <div className="text-white text-sm font-bold">{toast.label}</div>
              <div className="text-amber-200/60 text-[10px]">{toast.contributor}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
