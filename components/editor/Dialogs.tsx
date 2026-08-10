"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toCode } from "@/lib/exporters";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { useEditorStore } from "@/store/useEditorStore";
import { useSceneStore } from "@/store/useSceneStore";
import { shortcuts } from "./shortcuts";

function CodeDialog({ onClose }: { onClose: () => void }) {
  const [code] = useState(() => toCode(useSceneStore.getState()));
  const [copied, setCopied] = useState(false);
  const hasFiles = useSceneStore((state) => state.objects.some(({ source }) => source.kind === "file"));

  return (
    <Dialog title="React Three Fiber code" onClose={onClose}>
      {hasFiles && (
        <p className="mb-3 text-sm leading-relaxed text-soft">
          Put your model files into <code className="font-mono text-ink">public/models</code> of your project.
        </p>
      )}
      <pre className="scroll-slim max-h-[50vh] overflow-auto rounded-lg bg-field p-4 font-mono text-xs leading-relaxed" tabIndex={0}>{code}</pre>
      <Button
        look="primary"
        className="mt-4 w-full"
        onClick={async () => {
          await navigator.clipboard.writeText(code);
          setCopied(true);
        }}
      >
        {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? "Copied" : "Copy code"}
      </Button>
    </Dialog>
  );
}

function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Shortcuts" onClose={onClose}>
      <dl className="grid gap-x-8 sm:grid-cols-2">
        {shortcuts.map(({ keys, text }) => (
          <div key={keys} className="flex items-center justify-between border-b border-line py-2 text-sm">
            <dt>{text}</dt>
            <dd>
              <kbd className="rounded-md bg-field px-2 py-1 font-mono text-xs">{keys}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}

export default function Dialogs() {
  const dialog = useEditorStore((state) => state.dialog);
  const close = () => useEditorStore.getState().openDialog(null);
  if (dialog === "code") return <CodeDialog onClose={close} />;
  if (dialog === "shortcuts") return <ShortcutsDialog onClose={close} />;
  return null;
}
