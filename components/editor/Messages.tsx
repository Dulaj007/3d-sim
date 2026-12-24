"use client";

import { CircleAlert, X } from "lucide-react";
import { useEditorStore } from "@/store/useEditorStore";

export default function Messages() {
  const messages = useEditorStore((state) => state.messages);
  const { dismiss } = useEditorStore.getState();

  return (
    <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-3 z-20 grid justify-items-center gap-2 px-3">
      {messages.map(({ id, text, kind, action }) => (
        <div key={id} className="pointer-events-auto flex max-w-lg animate-rise items-center gap-3 rounded-xl border border-line bg-panel py-2 pr-2 pl-4 text-sm shadow-xl">
          {kind === "error" && <CircleAlert size={17} className="shrink-0 text-danger" aria-hidden />}
          <span className="leading-snug">{text}</span>
          {action && (
            <button
              type="button"
              className="rounded-md px-2 py-1 font-semibold text-accent hover:bg-hover"
              onClick={() => {
                action.run();
                dismiss(id);
              }}
            >
              {action.label}
            </button>
          )}
          <button type="button" aria-label="Close message" className="rounded-md p-1.5 text-soft hover:text-ink" onClick={() => dismiss(id)}>
            <X size={15} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
