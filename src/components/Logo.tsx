export function Logo({
  size = 24,
  variant = "tile",
  className = "",
}: {
  size?: number;
  variant?: "tile" | "light" | "dark";
  className?: string;
}) {
  const strokeColor = variant === "light" ? "#182a3d" : "#182a3d";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {variant === "tile" ? (
        <rect width="32" height="32" fill="#e6ebef" />
      ) : null}
      <rect x="6" y="6" width="4" height="20" fill={strokeColor} />
      <path
        d="M10 8H18L24 13.5V18.5L18 24H16"
        stroke={strokeColor}
        strokeWidth="4"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
      <circle cx="13.5" cy="24" r="3" fill="#c2410c" />
    </svg>
  );
}
