import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { appName, githubUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Guide",
  description: `How to arrange, animate and export 3D scenes with ${appName}.`,
};

const steps = [
  ["Add something", "Drop a .glb, .gltf or .obj file anywhere, choose one of the simple shapes above the object list, or open the sample scene. A .gltf that points to other files needs them in the same drop."],
  ["Put it in place", "Press W to move, E to rotate and R to scale, then drag the handles. S moves in even steps. For exact numbers, type them into the inspector or drag the letter in front of a field."],
  ["Set the light", "Pick one of ten environments, or load your own .hdr or .exr file. The brightness slider works for both, and every light except Studio can also be the background."],
  ["Animate it", "Press K to add a keyframe, move the object, and press K again. Space plays the result."],
  ["Take it with you", "Choose Export at the top right. The project file opens here again, the others are for other programs."],
];

const exports = [
  ["Project", "scene.json", "Every object, keyframe, light and model file in one file. Open it here again."],
  ["3D file with animation", "scene.glb", "Blender, Unity, Godot, or your own page. Hidden objects are left out."],
  ["Picture", "scene.png", "The current view, 2560 pixels wide, without grid and handles."],
  ["React Three Fiber code", "Copied text", "The positions of all objects as a component. Without the keyframes, so use the .glb for motion."],
];

const code = `import { useAnimations, useGLTF } from "@react-three/drei";
import { useEffect } from "react";

export function Scene() {
  const { scene, animations } = useGLTF("/scene.glb");
  const { actions } = useAnimations(animations, scene);

  useEffect(() => {
    actions.Scene?.play();
  }, [actions]);

  return <primitive object={scene} />;
}`;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-soft">{children}</div>
    </section>
  );
}

export default function DocumentationPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 pt-6 pb-24">
      <nav className="flex items-center justify-between text-sm">
        <Link href="/" className="-ml-3 flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-field">
          <ArrowLeft size={16} aria-hidden /> Back to the editor
        </Link>
        <a href={githubUrl} className="rounded-lg px-3 py-2 text-soft hover:text-ink">
          Source on GitHub
        </a>
      </nav>

      <h1 className="mt-14 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">From a model to a moving scene</h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-soft">
        {appName} is for quick 3D layouts: try out where things go, let them move, and use the result somewhere else.
      </p>
      <Image
        src="/docs/editor.webp"
        alt="The editor with two butterflies on a branch, the inspector on the right and the timeline at the bottom"
        width={1440}
        height={900}
        loading="eager"
        className="mt-10 w-full rounded-xl border border-line"
      />

      <Section title="Your first scene">
        <ol className="space-y-5">
          {steps.map(([title, text], i) => (
            <li key={title} className="grid grid-cols-[2rem_1fr]">
              <span className="font-mono text-accent">{i + 1}</span>
              <span>
                <strong className="block font-medium text-ink">{title}</strong>
                {text}
              </span>
            </li>
          ))}
        </ol>
        <p>
          Press <kbd className="rounded-md bg-field px-2 py-1 font-mono text-xs text-ink">?</kbd> in the editor to see all shortcuts.
        </p>
      </Section>

      <Section title="How keyframes work">
        <p>
          A keyframe remembers position, rotation and size of one object, and where the camera was. The motion between two
          keyframes is calculated. Rotations always take the shortest way.
        </p>
        <p>
          Every keyframe knows how many seconds it takes to get there. Drag it along the timeline to change that. The
          inspector also sets how the motion starts and ends: evenly, softly, or fast with a gentle stop.
        </p>
        <p>
          Turn on the camera button in the timeline and the view flies along with the selected object. Select a keyframe to
          go back to it, or write the current position into it.
        </p>
      </Section>

      <Section title="What you can export">
        <dl className="divide-y divide-line border-y border-line">
          {exports.map(([title, file, text]) => (
            <div key={title} className="grid gap-x-6 py-4 sm:grid-cols-[13rem_1fr]">
              <dt className="font-medium text-ink">
                {title}
                <span className="block font-mono text-xs font-normal text-soft">{file}</span>
              </dt>
              <dd className="max-sm:mt-1">{text}</dd>
            </div>
          ))}
        </dl>
        <p>This plays the 3D file on a page that uses React Three Fiber:</p>
        <pre className="scroll-slim overflow-x-auto rounded-xl bg-field p-5 font-mono text-[13px] leading-relaxed text-ink" tabIndex={0}>
          {code}
        </pre>
      </Section>

      <Section title="Where your files are">
        <p>
          Your models stay on your device. Nothing is uploaded, and there is no account. Only the lights other than Studio
          are downloaded when you choose them.
        </p>
        <p>
          The last scene is kept in this browser, so it is still there after a reload. Clearing the browser data deletes it.
          Export the project to keep it for good, or to open it on another computer.
        </p>
      </Section>
    </main>
  );
}
