"use client";

import { Box, Circle, Cone, Cylinder, Square, Torus, Upload } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { addFiles, addShape } from "@/lib/actions";
import { LIGHT_TYPES, MODEL_TYPES } from "@/lib/importFiles";
import { Shape, shapes } from "@/lib/types";

const icons: Record<Shape, LucideIcon> = { box: Box, sphere: Circle, cylinder: Cylinder, cone: Cone, torus: Torus, plane: Square };

/** Button that opens the file picker. Several files can be chosen at once. */
export function UploadButton({ children, className, accept = `${MODEL_TYPES},.bin,.png,.jpg,.jpeg,.webp` }: { children: React.ReactNode; className: string; accept?: string }) {
  return (
    <label className={`focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${className}`}>
      <input
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          addFiles(event.target.files ?? []);
          event.target.value = ""; // So the same file can be chosen again
        }}
      />
      {children}
    </label>
  );
}

export const LIGHT_ACCEPT = LIGHT_TYPES;

/** Upload a model or add a simple shape. */
export default function AddMenu() {
  return (
    <div className="grid gap-2" data-tour="add">
      <UploadButton className="flex min-h-9 items-center justify-center gap-2 rounded-lg bg-field text-sm hover:bg-hover">
        <Upload size={16} aria-hidden /> Add model
      </UploadButton>
      <div className="grid grid-cols-6 gap-1" role="group" aria-label="Add a shape">
        {shapes.map((shape) => {
          const Icon = icons[shape];
          return (
            <button
              key={shape}
              type="button"
              aria-label={`Add ${shape}`}
              title={`Add ${shape}`}
              onClick={() => addShape(shape)}
              className="grid h-9 place-items-center rounded-lg text-soft hover:bg-hover hover:text-ink"
            >
              <Icon size={17} strokeWidth={1.8} aria-hidden />
            </button>
          );
        })}
      </div>
    </div>
  );
}
