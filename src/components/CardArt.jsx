import Brand from "./Brand";

export function Waves() {
  return (
    <svg className="waves" viewBox="0 0 500 310" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="foil" x2="1" y2=".25">
          <stop stopColor="#9284ff" stopOpacity="0" />
          <stop offset=".38" stopColor="#736aff" />
          <stop offset=".62" stopColor="#dfbdff" />
          <stop offset=".78" stopColor="#a498ff" />
          <stop offset="1" stopColor="#75ebff" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#foil)" strokeWidth="1.25">
        {Array.from({ length: 80 }, (_, i) => (
          <path key={i} d={`M-10 ${85 + i * 4} C200 ${430 - i * 5} 255 ${-115 + i * 8} 520 ${65 + i * 2.8}`} />
        ))}
      </g>
    </svg>
  );
}

export default function CardArt() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="orbit" /><div className="orbit" /><div className="orbit" />
      <div className="float">
        <div className="bank-card">
          <Waves />
          <Brand />
          <svg className="chip" viewBox="0 0 90 44" fill="none">
            <defs>
              <linearGradient id="metal" x2="1" y2="1">
                <stop stopColor="#85879a"/><stop offset=".52" stopColor="#f5f6ff"/><stop offset="1" stopColor="#878caa"/>
              </linearGradient>
            </defs>
            <rect x="1" y="1" width="53" height="42" rx="8" fill="url(#metal)" />
            <path stroke="#454765" strokeWidth=".8" d="M1 14H16V30H1M54 14H39V30H54M16 14L23 7H32L39 14M16 30L23 37H32L39 30M23 7V1M32 37V43M1 22H16M39 22H54"/>
            <path stroke="white" strokeWidth="2.5" strokeLinecap="round" d="M66 18Q69 22 66 26 M71 15Q76 22 71 29 M76 12Q83 22 76 32 M81 9Q90 22 81 35"/>
          </svg>
          <span className="digits">•••• •••• •••• 4829</span>
          <span className="card-label">Personal</span>
          <span className="circles" />
        </div>
      </div>
    </div>
  );
}
