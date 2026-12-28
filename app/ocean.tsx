import styles from "./home.module.css";

// Each ribbon fans out from its crest to a second, offset Bézier curve.
const layers = [
  {
    colors: ["#99dfff", "#effeff", "#6fceff", "#2785ef"],
    top: [0, 120, 350, 390, 636, 204, 870, 228, 1210, 263, 1280, -75, 1600, 40],
    base: [
      0, 460, 245, 390, 536, 266, 820, 320, 1260, 450, 1420, 130, 1600, 270,
    ],
  },
  {
    colors: ["#2f84fa", "#68deff", "#128cef", "#204de3"],
    top: [0, 178, 315, 440, 524, 38, 851, 202, 1140, 347, 1320, 192, 1600, 136],
    base: [
      0, 338, 305, 511, 542, 134, 850, 317, 1120, 450, 1320, 203, 1600, 258,
    ],
  },
  {
    colors: ["#103acc", "#1a83fe", "#32d4ef", "#124cdf"],
    top: [0, 52, 332, 56, 389, 351, 790, 276, 1050, 228, 1320, 455, 1600, 173],
    base: [
      0, 333, 251, 94, 435, 455, 816, 376, 1180, 299, 1320, 533, 1600, 315,
    ],
  },
  {
    colors: ["#122dae", "#1b63f3", "#1244ce", "#14298c"],
    top: [
      0, 248, 319, 139, 422, 393, 838, 334, 1170, 287, 1282, 208, 1600, 344,
    ],
    base: [
      0, 430, 300, 327, 469, 490, 870, 421, 1160, 375, 1370, 305, 1600, 520,
    ],
  },
];
export function Ocean() {
  return (
    <svg
      className={styles.sea}
      viewBox="0 0 1600 400"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {layers.map(({ colors }, i) => (
          <linearGradient
            id={"ocean" + i}
            key={i}
            x1="0"
            x2="1"
            y1="0"
            y2="0.14"
          >
            {colors.map((c, j) => (
              <stop key={j} offset={j / 3} stopColor={c} />
            ))}
          </linearGradient>
        ))}
      </defs>
      {layers.map(({ top, base }, i) => {
        function curve(t: number) {
          const [x, y, ...rest] = top.map((v, j) =>
            Math.round(v + (base[j] - v) * t),
          );
          return "M" + x + " " + y + " C" + rest.join(" ");
        }
        return (
          <g key={i} className={styles.drift}>
            <path d={curve(0) + " V550 H0 Z"} fill={"url(#ocean" + i + ")"} />
            {Array.from({ length: 32 }, (_, j) => (
              <path
                key={j}
                d={curve((j / 32) ** 1.48)}
                fill="none"
                stroke="white"
                strokeWidth={j === 0 ? 2 : 0.85}
                opacity={0.74 * (1 - j / 32) ** 1.6}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
