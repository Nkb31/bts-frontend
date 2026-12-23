import { useState } from "react";
import { FiPlay, FiPause } from "react-icons/fi";
import Brand from "./Brand";

export function Waves() {
  return (
    <svg className="waves" viewBox="0 0 500 310" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="foil" x2="1" y2=".25">
          <stop stopColor="#72acfe" stopOpacity="0" />
          <stop offset=".38" stopColor="#4698ff" />
          <stop offset=".62" stopColor="#ffdda2" />
          <stop offset=".78" stopColor="#93d6ff" />
          <stop offset="1" stopColor="#89edff" />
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

export default function CardArt({ pausedView = false }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="scene" data-paused={paused || pausedView} data-preview={pausedView}>
      <div className="orbit" /><div className="orbit" /><div className="orbit" />
      <div className="float" aria-hidden="true">
        <div className="bank-card" onPointerMove={event => {
          if (paused || event.pointerType !== "mouse") return;
          const card = event.currentTarget;
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--shine-x", (event.clientX - rect.left) / rect.width * 100 + "%");
          card.style.setProperty("--shine-y", (event.clientY - rect.top) / rect.height * 100 + "%");
        }}>
          <Waves />
          <Brand />
          <svg className="chip" viewBox="0 0 90 44" fill="none">
            <defs>
              <linearGradient id="metal" x2="1" y2="1">
                <stop stopColor="#ae8948"/><stop offset=".52" stopColor="#fff3cc"/><stop offset="1" stopColor="#d8ae67"/>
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
      <button type="button" className="motion-toggle" hidden={pausedView} onClick={() => setPaused(!paused)}
        aria-label={paused ? "Play card animation" : "Pause card animation"}>
        {paused ? <FiPlay /> : <FiPause />}
      </button>
    </div>
  );
}
