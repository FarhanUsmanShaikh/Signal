// A small, scalable illustration for the service status panel.
export function Landscape() {
  return (
    <svg aria-hidden="true" className="landscape" viewBox="0 0 400 154" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--haze)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--haze)" />
        </linearGradient>
        <path id="pine" d="M0 0l-3 7 1.7-.4-3.4 6 2-.6-4 7 5.7-1v5h2v-5l5.7 1-4-7 2 .6-3.4-6L3 7Z" />
      </defs>
      <path fill="url(#sky)" d="M0 0h400v155H0Z" />
      <circle cx="267" cy="103" r="39" fill="var(--sun)" />
      <path
        d="m0 93 33 3 29-6 36 10 30-5 20 3 53-15 12 2 25-8 35 14 14 2 34 12 79-31v80H0"
        fill="var(--far)"
      />
      <path
        d="m0 87 42 11 24 1 43 16 61-13 14 1 11-4 55 11 26 1 62-24 34-2 28-9v78H0Z"
        fill="var(--mid)"
      />
      <path d="M0 106q35-11 97 11l33 8 61-13 38 4 29 8 76 12v18H0Z" fill="var(--near)" />
      <g fill="none" stroke="#284746" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M330 102l11-67 11 67m-19-16 15-12-11-10 8-9-5-9m9 40-15-12 11-10-8-9 5-9m-10 29h18m-14-11h10m-8-9h7m-9-11h10m-5-16v12"
          strokeWidth="1.7"
        />
        <path
          d="M335 22q-6 6 0 12m12-12q6 6 0 12m-17-17q-10 11 0 22m22-22q10 11 0 22m-27-27q-14 16 0 32m32-32q14 16 0 32"
          stroke="var(--pulse)"
          strokeWidth="1.7"
        />
        <path
          d="M211 63q4-1 7 3 1-5 6-6m-28 12q3 0 5 2 1-3 4-4m25-21q3 0 5 2 1-3 4-4"
          strokeWidth="1.4"
        />
      </g>
      <circle cx="341" cy="28" r="3.7" fill="var(--pulse)" />
      <g fill="#35645b">
        <path d="M0 114q34-9 82 9l33 5 54 13 75 13H0Z" />
        {[0, 8, 19, 29, 37, 46, 57, 70, 79, 90, 101, 113, 120].map((x, i) => (
          <use
            key={x}
            href="#pine"
            transform={
              'translate(' +
              x +
              ' ' +
              (111 + x * 0.15) +
              ') scale(' +
              (1.45 - (i % 3) * 0.31 - x * 0.006) +
              ') translate(0 -19)'
            }
          />
        ))}
      </g>
      <g fill="#1f4945">
        <path d="M0 138q56-16 101-1l35 5q35 6 89-11l47-13 33-16 24-7 18 1 21-7 32-3v70H0Z" />
        {[
          212, 221, 234, 244, 251, 260, 268, 275, 281, 287, 297, 303, 310, 318, 324, 360, 368, 375, 387,
          397,
        ].map((x, i) => (
          <use
            key={x}
            href="#pine"
            transform={
              'translate(' +
              x +
              ' ' +
              Math.max(87, 140 - (x - 210) * 0.36) +
              ') scale(' +
              ((x > 350 ? 1.8 : 1.02) - (i % 3) * 0.18) +
              ') translate(0 -18)'
            }
          />
        ))}
      </g>
    </svg>
  );
}
