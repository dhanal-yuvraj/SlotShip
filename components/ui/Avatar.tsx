import { cn, initials } from "@/lib/utils";

/** Square, hairline-bordered avatar (Read.cv style). Falls back to initials. */
export function Avatar({
  name,
  image,
  size = 32,
  className,
}: {
  name?: string | null;
  image?: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) };
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={name ? `${name}'s avatar` : "Avatar"}
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        className={cn("shrink-0 rounded-sm border border-line bg-canvas object-cover", className)}
        style={style}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-sm border border-line bg-canvas font-mono font-medium text-ink",
        className,
      )}
      style={style}
    >
      {initials(name)}
    </span>
  );
}
