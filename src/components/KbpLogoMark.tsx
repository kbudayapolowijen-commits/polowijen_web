export function KbpLogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#242d23" />
      <rect x="3" y="3" width="58" height="58" rx="13" stroke="#5b7748" strokeWidth="2" />
      <path d="M32 9.5L36 16.5L43.5 14L40 21H24L20.5 14L28 16.5L32 9.5Z" fill="#b9a24a" />
      <path
        d="M19.5 24C23 22 27.2 21 32 21C36.8 21 41 22 44.5 24L43 38C42.2 45 37.2 50.5 32 52.5C26.8 50.5 21.8 45 21 38L19.5 24Z"
        fill="#fbf8f6"
      />
      <path d="M32 23.5L34.8 27L32 30.5L29.2 27L32 23.5Z" fill="#b9a24a" />
      <path d="M23 32.5C25.2 30.6 28.2 30.6 29.8 32.5C28 33.8 25 33.8 23 32.5Z" fill="#242d23" />
      <path d="M34.2 32.5C35.8 30.6 38.8 30.6 41 32.5C39 33.8 36 33.8 34.2 32.5Z" fill="#242d23" />
      <path
        d="M32 32.5V39.5M26.5 43.2C28.2 41.8 30.2 41.8 32 42.8C33.8 41.8 35.8 41.8 37.5 43.2"
        stroke="#242d23"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M28.5 46.5H35.5" stroke="#b9a24a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
