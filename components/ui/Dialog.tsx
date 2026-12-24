"use client";

import { X } from "lucide-react";
import { ReactNode, useEffect, useRef } from "react";
import IconButton from "./IconButton";

/** Uses the browser's own dialog, which keeps the focus inside and closes with Escape. */
export default function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose(); // Click beside the window
      }}
      className="m-auto w-[min(620px,calc(100vw-24px))] animate-rise rounded-2xl border border-line bg-panel p-0 text-ink shadow-2xl backdrop:bg-black/60"
    >
      <div className="p-5">
        <header className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </header>
        {children}
      </div>
    </dialog>
  );
}
