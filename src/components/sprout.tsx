/** Hand-drawn sprout mark — the Thinker logo glyph. */
export function Sprout({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 21.5V10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 13.5C7.6 13.5 5.2 10.9 5.2 6.9C9.7 6.9 12.1 9.5 12 13.5Z" fill="currentColor" />
      <path
        d="M12 10.5C12.2 6.4 15 4 19.2 4.2C19 8.3 16.2 10.7 12 10.5Z"
        fill="currentColor"
        opacity="0.8"
      />
    </svg>
  );
}

/** Potted sprout for empty states. */
export function SproutPot({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="76" cy="17" r="8" stroke="currentColor" strokeWidth="2" opacity="0.3" />
      <path
        d="M33 60h30l-3.5 24a4 4 0 0 1-4 3.4H40.5a4 4 0 0 1-4-3.4L33 60Z"
        fill="currentColor"
        opacity="0.16"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M27 60h42" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M48 60V38" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M48 44c-9 0-14-5.5-14-14 9 0 14 5.5 14 14Z" fill="currentColor" />
      <path
        d="M48 38c.4-8 5.6-12.4 14-12 0 8.4-5.4 12.6-14 12Z"
        fill="currentColor"
        opacity="0.75"
      />
    </svg>
  );
}
