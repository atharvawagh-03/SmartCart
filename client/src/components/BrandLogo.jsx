/**
 * BrandLogo — SmartCart vector shopping trolley mark formed from an S + C monogram.
 * Uses cobalt blue for the handle, upper S-basket, and left wheel, and theme-aware
 * currentColor for the lower C-chassis and right wheel.
 */
const BrandLogo = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left handle & slanted post */}
      <path
        d="M 12 19 L 23 19 Q 26 19 27.5 22.5 L 36.5 49.5"
        className="stroke-blue-600 dark:stroke-blue-500"
        strokeWidth="7.2"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Upper S-shaped basket */}
      <path
        d="M 76.5 39.5 L 81.5 29.5 Q 82.5 27 79.5 27 L 41 27 A 7 7 0 0 0 41 41 L 67 41 A 7 7 0 0 1 67 55 L 59 55"
        className="stroke-blue-600 dark:stroke-blue-500"
        strokeWidth="7.2"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Lower C-shaped chassis */}
      <path
        d="M 52.5 55 L 37.5 55 A 8.75 8.75 0 0 0 37.5 72.5 L 71.5 72.5"
        className="stroke-zinc-900 dark:stroke-white"
        strokeWidth="7.5"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Left wheel (Cobalt Blue) */}
      <circle cx="43.5" cy="83.5" r="4.8" className="fill-blue-600 dark:fill-blue-500" />

      {/* Right wheel (Charcoal / White in dark mode) */}
      <circle cx="65.5" cy="83.5" r="4.8" className="fill-zinc-900 dark:fill-white" />
    </svg>
  );
};

export default BrandLogo;
