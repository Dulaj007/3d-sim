"use client";

import { Play, Upload } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { openSample } from "@/lib/actions";
import { appName } from "@/lib/site";
import Button from "@/components/ui/Button";
import { UploadButton } from "./AddMenu";

/** Shown while the scene is empty. */
export default function Welcome() {
  const [loading, setLoading] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center p-4">
      <div className="pointer-events-auto w-full max-w-md animate-rise rounded-2xl bg-panel p-6 shadow-2xl sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Arrange 3D models. Animate them. Take the scene with you.</h1>
        <p className="mt-3 text-sm leading-relaxed text-soft">
          {appName} runs completely in your browser. Your files are not uploaded anywhere.
        </p>
        <UploadButton className="mt-6 grid place-items-center gap-1 rounded-xl border border-dashed border-soft/50 px-4 py-7 text-center hover:border-accent hover:bg-field">
          <Upload size={22} className="mb-1 text-accent" aria-hidden />
          <span className="font-medium">Drop a model here or choose a file</span>
          <span className="text-sm text-soft">GLB, GLTF or OBJ</span>
        </UploadButton>
        <Button
          className="mt-3 w-full"
          disabled={loading}
          onClick={async () => {
            setLoading(true);
            await openSample();
            setLoading(false);
          }}
        >
          <Play size={15} aria-hidden /> {loading ? "Loading the sample" : "Try the sample scene"}
        </Button>
        <Link href="/documentation" className="mt-4 block text-center text-sm text-soft underline underline-offset-4 hover:text-ink sm:hidden">
          Read the guide
        </Link>
      </div>
    </div>
  );
}
