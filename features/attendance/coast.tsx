import styles from "./coast.module.css";

// A single landscape sits behind the attendance controls. All motion is decorative.
export function Coast({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 760 260"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
      className={styles.coast}
    >
      <defs>
        <linearGradient id="skyline" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset=".68" stopColor="var(--haze)" />
        </linearGradient>
        <linearGradient id="harbour" x2="0" y2="1">
          <stop stopColor="var(--water)" />
          <stop offset="1" stopColor="var(--surf)" />
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#ffe6a6" />
          <stop offset="1" stopColor="#ffdd8c" stopOpacity="0" />
        </radialGradient>
        <path
          id="gull"
          d="M0 0q9 -3 15 4q3 -8 14 -9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path id="fir" d="M0 0l-8 24h4l-7 12h5l-8 15h28L6 36h5L4 24h4Z" />
      </defs>
      <path fill="url(#skyline)" d="M0 0h760v260H0z" />
      <g className="dark:hidden">
        <circle cx="465" cy="107" r="123" fill="url(#light)" />
        <circle cx="465" cy="107" r="39" fill="#fff8cf" />
      </g>
      <g className="hidden dark:block" fill="#e2f5ff">
        <path d="M483 63a34 34 0 1 1-40 44a32 32 0 0 0 40-44" />
        {Array.from({ length: 37 }, (_, i) => (
          <circle
            key={i}
            cx={150 + ((i * 179) % 610)}
            cy={7 + ((i * 67) % 103)}
            r={i % 4 === 0 ? 1.45 : 0.8}
            opacity={0.45 + (i % 5) * 0.12}
          />
        ))}
      </g>
      <g className={styles.cloud} fill="white" opacity=".46">
        <path d="M213 69q18-6 49-7q19-20 47-5q26-3 50 11zm285 29q19-6 54-6q17-13 35-3q29-3 45 9zM650 39q27-12 39-8q16-14 44-2l27 11Z" />
      </g>
      <g className={styles.birds} color="var(--distant)">
        <use href="#gull" transform="translate(365 77) rotate(-8) scale(.84)" />
        <use href="#gull" transform="translate(401 58) scale(.58)" />
        <use href="#gull" transform="translate(345 51) rotate(13) scale(.48)" />
      </g>
      <path
        fill="var(--ridge)"
        d="M0 91L161 76L250 133L308 105L335 119L373 108L413 131L441 127L500 158L538 144L594 117L633 132L708 93L760 115V192H0Z"
      />
      <path
        fill="var(--distant)"
        opacity=".65"
        d="M0 108L180 105L267 140L314 125L356 144L395 147L461 172H0ZM434 174L510 157L560 151L647 121L760 138V183Z"
      />
      <path fill="url(#harbour)" d="M0 170H760V260H0Z" />
      <g
        className={styles.tide}
        stroke="var(--glint)"
        strokeLinecap="round"
        fill="none"
      >
        {Array.from({ length: 25 }, (_, i) => (
          <path
            key={i}
            opacity={1 - i * 0.029}
            strokeWidth={1 + (i % 3) * 0.55}
            d={
              "M" +
              (421 + ((i * 47) % 65)) +
              " " +
              (172 + i * 3.6) +
              "h" +
              (9 + ((i * 33) % 51))
            }
          />
        ))}
        {Array.from({ length: 37 }, (_, i) => (
          <path
            key={i}
            opacity=".36"
            d={
              "M" +
              (100 + ((i * 177) % 620)) +
              " " +
              (174 + ((i * 43) % 84)) +
              "h" +
              (10 + (i % 7) * 7)
            }
          />
        ))}
      </g>
      <path
        fill="var(--mid)"
        d="M0 149l257 6 33 12 47 2 58 18H0ZM760 126l-43 8-55 26-30 4-64 21h192Z"
      />
      <g transform="translate(632 56)">
        {active && (
          <path d="M0 21L-212 9V65Z" fill="#fff5a2" className={styles.beam} />
        )}
        <path fill="#f6fafb" d="M-9 28H9L17 108H-17Z" />
        <path fill="#ff734f" d="M-10 44H10L12 58H-12ZM-14 78H14L15 91H-15Z" />
        <path fill="#213957" opacity=".22" d="M0 28H9L17 108H0Z" />
        <path
          fill="#15385b"
          d="M-13 28H13V33H-13ZM-9 13H9V28H-9ZM-13 13L0 2L13 13ZM-4 95H4V108H-4ZM-2 66H2V72H-2Z"
        />
        <path
          d="M0-4V5M-13 29V22H13V29"
          fill="none"
          stroke="#143455"
          strokeWidth="1.5"
        />
        <path fill="#ffdb7d" d="M-6 16H6V26H-6Z" />
        <circle cx="0" cy="21" r={active ? 24 : 12} fill="url(#light)" />
      </g>
      <g fill="var(--cliff)">
        <path d="M525 203l20-17 29-4 30-21 21-4 33 3 33-11 24 10 45-9v61Z" />
        {Array.from({ length: 14 }, (_, i) => (
          <use
            href="#fir"
            key={i}
            transform={
              "translate(" +
              (668 + i * 8) +
              " " +
              (133 - i * 2 - (i % 4) * 7) +
              ") scale(" +
              (0.52 + (i % 4) * 0.14) +
              ")"
            }
          />
        ))}
      </g>
      <g fill="var(--front)">
        <path d="M760 166l-64 14-32 19-49 10-32 24-26 3-68 24h271ZM0 166l215 16 57 28 55 11 71 39H0Z" />
        {Array.from({ length: 13 }, (_, i) => (
          <use
            href="#fir"
            key={i}
            transform={
              "translate(" +
              (155 + i * 10) +
              " " +
              (125 + i * 5 - (i % 4) * 8) +
              ") scale(" +
              (1.3 - i * 0.06 + (i % 4) * 0.16) +
              ")"
            }
          />
        ))}
      </g>
    </svg>
  );
}
