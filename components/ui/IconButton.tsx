import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

type Props = ComponentProps<"button"> & {
  icon: LucideIcon;
  label: string; // Read out by screen readers and shown as a tooltip
  shortcut?: string;
  active?: boolean; // Only for buttons that stay on
};

export default function IconButton({ icon: Icon, label, shortcut, active, className = "", ...props }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      aria-keyshortcuts={shortcut}
      title={shortcut ? `${label} (${shortcut})` : label}
      className={`grid size-9 shrink-0 place-items-center rounded-lg transition-colors disabled:opacity-35 ${
        active ? "bg-hover text-accent" : "text-ink enabled:hover:bg-field"
      } ${className}`}
      {...props}
    >
      <Icon size={18} strokeWidth={1.9} aria-hidden />
    </button>
  );
}
