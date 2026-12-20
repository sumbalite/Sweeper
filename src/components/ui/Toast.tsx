"use client";

import { useSyncExternalStore } from "react";
import clsx from "clsx";
import { CheckCircle2, Info, Sparkles } from "lucide-react";

type Tone = "success" | "info" | "accent";
type Item = { id: number; text: string; tone: Tone };

let items: Item[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export const toast = {
  show(text: string, tone: Tone = "success") {
    const id = ++seq;
    items = [...items.slice(-2), { id, text, tone }];
    notify();
    setTimeout(() => {
      items = items.filter((i) => i.id !== id);
      notify();
    }, 3200);
  },
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSnapshot = () => items;
const serverSnapshot: Item[] = [];

export function ToastViewport() {
  const list = useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
  if (list.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-[3000] mx-auto flex max-w-app flex-col items-center gap-2 px-4 print:hidden"
    >
      {list.map((item) => (
        <div
          key={item.id}
          className={clsx(
            "animate-pop flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-lg",
            item.tone === "success" && "bg-primary text-primary-fg",
            item.tone === "accent" && "bg-accent text-accent-fg",
            item.tone === "info" && "bg-surface text-fg ring-1 ring-border",
          )}
        >
          {item.tone === "success" && <CheckCircle2 className="size-4 shrink-0" aria-hidden />}
          {item.tone === "accent" && <Sparkles className="size-4 shrink-0" aria-hidden />}
          {item.tone === "info" && <Info className="size-4 shrink-0" aria-hidden />}
          <span>{item.text}</span>
        </div>
      ))}
    </div>
  );
}
