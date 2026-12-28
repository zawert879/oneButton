import { FC } from "react"

const COLORS = ['#e8372f', '#ff8c1a', '#ffe23d', '#9ad42a', '#1f9d4d', '#17b8a6', '#5cc8ff', '#3b6cff', '#9b5cff', '#ff7ac2']
const INK = '#1d1a26'

export const Buddy: FC<{ number: number, className?: string }> = ({ number, className }) => (
  <svg viewBox="-52 -43 104 93" className={className} aria-hidden>
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <path d="M-40 21A40 61 0 0 1 40 21Z" fill={COLORS[(number - 1) % COLORS.length]} />
      <ellipse cx="-18" cy="-25" rx="10" ry="5" transform="rotate(-28 -18 -25)" fill="#fff" fillOpacity="0.6" stroke="none" />
      <g fill="#fff" strokeWidth="2.5">
        <ellipse cx="-13.5" cy="-9" rx="8.5" ry="10" />
        <ellipse cx="13.5" cy="-9" rx="8.5" ry="10" />
      </g>
      <g fill={INK} stroke="none">
        <circle cx="-13.5" cy="-9" r="4.3" />
        <circle cx="13.5" cy="-9" r="4.3" />
      </g>
      <path d="M-6.7 6.4A7.5 7.5 0 0 0 6.7 6.4" fill="none" strokeLinecap="round" />
      <rect x="-49" y="19" width="98" height="28" rx="10" fill="#4b465c" />
    </g>
    <text y="42" textAnchor="middle" fontFamily="'Dela Gothic One', Rubik, sans-serif" fontSize="24" fill="#fff">{number}</text>
  </svg>
)
