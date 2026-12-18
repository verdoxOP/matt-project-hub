// The application launcher button: an original "m" mark in Breeze blue
export function LauncherMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id="plasma-launcher-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5bc4f5" />
          <stop offset="1" stopColor="#1d7fd0" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="14.5" fill="url(#plasma-launcher-mark)" />
      <path
        d="M9 21.5v-8.2c0-1.4 1.1-2.5 2.5-2.5s2.5 1.1 2.5 2.5v8.2m0-8.2c0-1.4 1.1-2.5 2.5-2.5s2.5 1.1 2.5 2.5v8.2m0-8.2c0-1.4 1.1-2.5 2.5-2.5s2.5 1.1 2.5 2.5v8.2"
        fill="none"
        stroke="#fcfcfc"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
