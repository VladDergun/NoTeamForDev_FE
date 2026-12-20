export function StackArt() {
  return (
    <svg
      viewBox="0 0 360 220"
      aria-hidden="true"
      className="absolute right-2 top-1/2 hidden h-60 -translate-y-1/2 md:block lg:right-12"
    >
      <defs>
        <pattern id="grid" width="48" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 12 24 0 48 12 24 24Z" stroke="#9282d5" opacity=".27" fill="none" />
        </pattern>
        <linearGradient id="top" x2="1" y2="1">
          <stop stopColor="#997fff" />
          <stop offset="1" stopColor="#5326df" />
        </linearGradient>
      </defs>
      <path d="M0 112 180 22 360 112 180 202Z" fill="url(#grid)" />
      <g strokeLinejoin="round" strokeWidth="2" stroke="#352074">
        {[70, 36, 2].map((offset, i) => (
          <g key={offset} transform={'translate(0 ' + offset + ')'}>
            <path
              d="M85 69 180 23 275 69V83L180 130 85 83Z"
              fill={['#9b8cff', '#a3e4bb', '#4b24cf'][i]}
            />
            <path d="M85 69 180 23 275 69 180 116Z" fill={['#e1ddff', '#c6ffdb', 'url(#top)'][i]} />
            <path d="M180 116V130" />
          </g>
        ))}
        <path
          d="m166 58-26 5 10 14m43-16 20 10-19 9m-6-29-18 36"
          stroke="white"
          fill="none"
          strokeLinecap="round"
          strokeWidth="5"
        />
        <path d="M57 58v26M44 71h26m215 68v24m-12-12h24" stroke="#7652e3" strokeWidth="4" />
        <path d="M269 13q1 19 18 20-17 1-18 20-1-19-18-20 17-1 18-20Z" fill="#ffbc5f" />
        <circle cx="67" cy="147" r="7" fill="#ffbc5f" />
      </g>
    </svg>
  )
}
