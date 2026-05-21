type Props = { corner: "tl" | "tr" | "bl" | "br"; size?: number };

const paths = {
  tl: (s: number) => `M0,${s}V0h${s}`,
  tr: (s: number) => `M${s},0v${s}H0`,
  bl: (s: number) => `M0,0v${s}h${s}`,
  br: (s: number) => `M${s},${s}V0H0`,
} as const;

export function HudFrame({ corner, size = 26 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden
    >
      <path d={paths[corner](size)} />
    </svg>
  );
}
