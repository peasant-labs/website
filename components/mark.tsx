/**
 * the peasant mark — a wheat stalk with two pairs of awns, the geometry of
 * fairtrade's WHEAT_LOGO. app/icon.svg (the favicon) has three on purpose:
 * the number of pairs tells one app's tab from another's.
 *
 * decorative by default (aria-hidden); the surrounding link/heading
 * carries the accessible name. inherits color via `currentColor`.
 */
export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 18 22"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9 21V3" />
      <path d="M9 7 5 4" />
      <path d="M9 7l4-3" />
      <path d="M9 11 5 8" />
      <path d="M9 11l4-3" />
    </svg>
  );
}
