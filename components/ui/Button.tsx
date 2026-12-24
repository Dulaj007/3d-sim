import type { ComponentProps } from "react";

const looks = {
  primary: "bg-accent text-black font-semibold enabled:hover:brightness-110",
  quiet: "bg-field text-ink enabled:hover:bg-hover",
};

export default function Button({ look = "quiet", className = "", ...props }: ComponentProps<"button"> & { look?: keyof typeof looks }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3.5 text-sm whitespace-nowrap transition disabled:opacity-40 ${looks[look]} ${className}`}
      {...props}
    />
  );
}
