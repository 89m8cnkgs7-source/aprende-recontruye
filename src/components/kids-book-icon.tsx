import { useState } from "react";

export function KidsBookIcon() {
  const [imageFailed, setImageFailed] = useState(false);
  if (!imageFailed) {
    return (
      <img
        src="/assets/kids/kids-book-red.png"
        alt=""
        aria-hidden="true"
        className="kids-book-icon"
        onError={() => setImageFailed(true)}
      />
    );
  }
  return (
    <svg
      viewBox="0 0 40 32"
      width="1.25em"
      height="1.25em"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M20 7C16 3.7 10.2 2.7 3.2 4.2v21.4c7-.9 12.8.2 16.8 3.1 4-2.9 9.8-4 16.8-3.1V4.2C29.8 2.7 24 3.7 20 7Z"
        fill="#e53935"
        stroke="#d32f2f"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M20 8.1C16.4 5.6 11.3 4.8 5.2 5.9v17.2c5.9-.6 10.7.2 14.8 2.8V8.1Z" fill="#ffffff" />
      <path d="M20 8.1c3.6-2.5 8.7-3.3 14.8-2.2v17.2c-5.9-.6-10.7.2-14.8 2.8V8.1Z" fill="#ffffff" />
      <path d="M20 8.1v17.8" fill="none" stroke="#d32f2f" strokeWidth="1.4" />
      <path
        d="M8.2 10.2c2.7-.2 5.2.1 7.5 1M8.2 13.7c2.7-.2 5.2.1 7.5 1M24.3 11.2c2.3-.9 4.8-1.2 7.5-1M24.3 14.7c2.3-.9 4.8-1.2 7.5-1"
        fill="none"
        stroke="#b8d2e6"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}
