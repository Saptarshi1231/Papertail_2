export function BrandMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Globe outline */}
      <circle cx="12" cy="12" r="9.5" opacity="0.95" />
      {/* Fingerprint ridges inside globe */}
      <path d="M7.6 11.4a4.6 4.6 0 0 1 8.8 0" />
      <path d="M9 12.2a3 3 0 0 1 6 0c0 2.1-.6 3.7-1.6 5.1" />
      <path d="M12 12v1.6c0 1.4-.4 2.7-1.2 3.8" />
      <path d="M7.8 14.3c.2 1 .6 2 1.2 2.8" />
      <path d="M16.1 14c-.1.9-.4 1.8-.9 2.6" />
    </svg>
  );
}

export function FingerprintWatermark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 240"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M120 26c52 0 94 42 94 94" opacity="0.45" />
      <path d="M26 120c0-52 42-94 94-94" opacity="0.25" />
      <path d="M46 120c0-41 33-74 74-74s74 33 74 74c0 24-7 48-20 68" />
      <path d="M64 120c0-31 25-56 56-56s56 25 56 56c0 26-9 51-24 72" />
      <path d="M82 120c0-21 17-38 38-38s38 17 38 38c0 28-10 53-28 74" />
      <path d="M100 120c0-11 9-20 20-20s20 9 20 20c0 29-11 54-30 74" />
      <path d="M120 118v12c0 22-8 44-22 61" />
      <path d="M52 146c3 15 9 30 18 43" opacity="0.65" />
      <path d="M72 152c3 13 9 26 17 38" opacity="0.8" />
      <path d="M188 148c-3 12-7 23-13 33" opacity="0.5" />
    </svg>
  );
}
