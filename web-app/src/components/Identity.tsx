import type { Page } from "../lib"

// Navigation pictograms share one 24-unit grid and one secondary detail.
const marks: Record<Page, [string, string]> = {
  orders: ["M4 8h16l1 13H3L4 8Z", "M8 10V7a4 4 0 0 1 8 0v3"],
  finance: ["M20 9V7H5a2 2 0 0 1 0-4h13v4M3 5v13a2 2 0 0 0 2 2h15v-4", "M21 11h-5a2 2 0 0 0 0 4h5Z"],
  dashboard: ["M3 3h7v10H3zM14 11h7v10h-7zM3 17h7v4H3z", "M14 3h7v4h-7z"],
  bookings: ["M11 5h10M11 12h10M11 19h10M3 12h3M3 19h3", "m2 5 1.6 1.5L7 3"],
  calendar: ["M3 6h18v15H3zM7 3v5M17 3v5M3 11h18", "M7 15h3v2H7z"],
  clients: [
    "M14 8a4.25 4.25 0 1 1-8.5 0A4.25 4.25 0 1 1 14 8M2 21v-1a7.8 6 0 0 1 15.6 0v1",
    "M17 4q6 4 0 8m2 3q3 1 3 6",
  ],
  services: ["M2 8 12 3l10 5-10 5zM2 12l10 5 10-5", "M2 16l10 5 10-5"],
  employees: ["M3 7h18v14H3zM16 7V3H8v4M3 13q9 3 18 0", "M10 13h4v3h-4z"],
  analytics: ["M4 20v-6h3v6zM10.5 20V9h3v11z", "M17 20V3h3v17z"],
  settings: ["M3 6h3m5 0h10M3 12h10m5 0h3M3 18h3m5 0h10M6 4h5v4H6zm0 12h5v4H6z", "M13 10h5v4h-5z"],
}
export function Sign({ name }: { name: Page }) {
  const [main, detail] = marks[name]
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={main} />
      <path className="accent-stroke" d={detail} />
    </svg>
  )
}

export function Emblem() {
  return (
    <svg viewBox="0 0 42 42" width="38" height="38" aria-hidden="true">
      <circle r="21" cx="21" cy="21" fill="#bce4d8" />
      <clipPath id="frame">
        <circle r="21" cx="21" cy="21" />
      </clipPath>
      <g clipPath="url(#frame)" fill="#1e1e1c">
        <path d="M5 45q0-9 10-14l1-5Q9 20 12 13q2-6 7-6c8-3 13 3 13 5l-3 3-2 2-4 10 2 4q9 3 12 14Z" />
        <path d="M18 17q4 1 6-4l4 2v3l3 5-3 1-1 5q-1 2-7-2v3l-5-1 1-7q-3-1-2-4 1-2 4 1" fill="#ffe1c1" />
        <path d="M18 19q2 5 6 5l4-1-1 6q-8 1-9-10M24 18l3-1-.5 1.3z" />
        <path d="M14 30q4 4 10 1l4 1-9 5Z" fill="#fff5e0" />
      </g>
    </svg>
  )
}

// Small two-ink illustrations for the price list. Illustrations follow service names.
export function ServicePrint({ name }: { name: string }) {
  const ink = "#193736",
    orange = "var(--signal)"
  const n = name.toLowerCase()
  const drawing = /машинк/.test(n) ? (
    <g transform="rotate(32 32 32)">
      <path d="M22 8h20v7H22zM20 15h24l-4 36q0 6-8 6t-8-6z" fill={ink} />
      <path d="M25 29h14l-2 20q0 4-5 4t-5-4Z" fill={orange} stroke="none" />
      <path d="M25 9v4m4-4v4m4-4v4m4-4v4m-9 10h8" stroke="white" />
    </g>
  ) : /бород|брить/.test(n) && !n.includes("стрижка") ? (
    <g transform="rotate(27 32 32)">
      <path d="M18 7h28v12H18zM30 19h4v11h-4z" fill={ink} />
      <path d="M19 11h26m-26 4h26" stroke="white" />
      <rect x="28" y="24" rx="3" width="8" height="33" fill={orange} />
      <path d="M29 33h6m-6 4h6m-6 4h6m-6 4h6m-6 4h6" />
    </g>
  ) : /камуфляж|окраш/.test(n) ? (
    <g transform="rotate(24 32 32)">
      <path d="M20 10h24v16H20z" fill={ink} />
      <path d="M20 23h24v8l-10 5-2 21-2-21-10-5z" fill={orange} />
      <path d="M24 10v9m3-9v7m9-7v9m4-9v7" stroke="white" />
    </g>
  ) : /укладк|детск/.test(n) ? (
    <g transform="rotate(44 32 32)">
      <path d="M22 9h20v46H22z" fill={ink} />
      {Array.from({ length: 11 }, (_, i) => (
        <path d={"M29 " + (12 + i * 4) + "h14"} stroke="#faf9f3" key={i} />
      ))}
      <path d="M25 12v40" stroke={orange} />
    </g>
  ) : /стрижк/.test(n) ? (
    <g transform="rotate(38 32 32)">
      <path d="M32 36 20 7q-2 10 5 19l11 15M32 36 44 7q2 10-5 19L28 41" fill={ink} />
      <circle cx="23" cy="47" r="7" strokeWidth="4" />
      <circle cx="41" cy="47" r="7" strokeWidth="4" stroke={orange} />
      <circle cx="32" cy="34" r="2" fill={orange} />
    </g>
  ) : (
    <path d="M32 6Q29 28 6 32q23 3 26 26 3-23 26-26Q35 28 32 6Z" fill={orange} />
  )
  return (
    <svg
      className="service-print"
      viewBox="0 0 64 64"
      aria-hidden="true"
      fill="none"
      stroke={ink}
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {drawing}
    </svg>
  )
}
