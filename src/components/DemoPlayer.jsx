import mp4 from "../assets/transfer.mp4";
import webm from "../assets/transfer.webm";
import poster from "../assets/transfer.webp";
import { demoMilestone } from "../services/demoMilestone";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiMaximize, FiMinimize, FiPause, FiPlay, FiRotateCcw } from "react-icons/fi";

const time = seconds => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
const chapters = [
  { start: 0, title: "Choose a sample amount" },
  { start: 4, title: "Review ₹2,500 for bills" },
  { start: 8, title: "Check the confirmation" },
];

function SpeedControl({ media }) {
  const root = useRef(null);
  const trigger = useRef(null);
  const leaveTimer = useRef(null);
  const [open, setOpen] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!root.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => {
      clearTimeout(leaveTimer.current);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current.focus({ preventScroll: true });
  }

  return (
    <div className="demo-speed" ref={root}
      onPointerEnter={e => {
        clearTimeout(leaveTimer.current);
        if (e.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={e => {
        if (e.pointerType !== "mouse" || !open) return;
        leaveTimer.current = setTimeout(() => {
          if (!root.current?.matches(":hover") && !root.current?.querySelector(":focus-visible")) setOpen(false);
        }, 200);
      }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={e => { if (e.key === "Escape" && open) close(); }}>
      <button type="button" ref={trigger} aria-expanded={open}
        aria-label={`Playback speed, ${speed} times`}
        onClick={e => setOpen(e.nativeEvent.pointerType === "mouse" || !open)}>
        {speed}&times;
      </button>
      {open && (
        <div className="speed-options" role="group" aria-label="Playback speed">
          {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => (
            <button key={rate} type="button" aria-pressed={speed === rate}
              onClick={() => {
                media.current.playbackRate = rate;
                setSpeed(rate);
                close();
              }}>
              {rate}&times;
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function DemoPlayer({ ref, onGuide }) {
  const container = useRef(null);
  const media = useRef(null);
  const seek = useRef(null);
  const manualPause = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [duration, setDuration] = useState(10);
  const [position, setPosition] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);

  function play() {
    const video = media.current;
    manualPause.current = false;
    video.muted = true;
    video.play().catch(error => {
      // A browser may require a tap, or scrolling away may interrupt play().
      if (error.name === "NotSupportedError") setFailed(true);
    });
  }

  function toggle() {
    const video = media.current;
    if (video.paused) play();
    else {
      manualPause.current = true;
      video.pause();
    }
  }

  useImperativeHandle(ref, () => ({
    watch() {
      container.current.scrollIntoView({ block: "center" });
      container.current.focus({ preventScroll: true });
      if (!failed) {
        media.current.currentTime = 0;
        play();
      }
    },
  }));

  useEffect(() => {
    const video = media.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    function sync() {
      if (!visible || document.hidden) video.pause();
      else if (!motion.matches && !manualPause.current && !video.ended && video.paused) play();
    }
    function motionChanged() {
      if (motion.matches) video.pause();
      else sync();
    }
    if (!window.IntersectionObserver) return;
    motion.addEventListener?.("change", motionChanged);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5;
      sync();
    }, { threshold: 0.5 });
    observer.observe(video);
    const fullscreen = () => setExpanded(document.fullscreenElement === container.current);
    document.addEventListener("fullscreenchange", fullscreen);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener?.("change", motionChanged);
      document.removeEventListener("fullscreenchange", fullscreen);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // Keep the slider in sync with the video without rendering React on every frame.
  useEffect(() => {
    const video = media.current;
    let frame;
    function update() {
      if (!seek.current) return;
      const seconds = video.currentTime;
      seek.current.value = seconds;
      seek.current.style.setProperty("--progress", (seconds / duration * 100) + "%");
      setPosition(Math.floor(seconds));
      if (playing) frame = requestAnimationFrame(update);
    }
    update();
    video.addEventListener("seeked", updateWhenPaused);
    function updateWhenPaused() {
      if (!playing) update();
    }
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("seeked", updateWhenPaused);
    };
  }, [playing, duration]);

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (container.current.requestFullscreen && document.fullscreenEnabled) await container.current.requestFullscreen();
      else if (media.current.webkitEnterFullscreen) media.current.webkitEnterFullscreen();
      else window.open(media.current.currentSrc, "_blank", "noopener");
    } catch {
      setExpanded(Boolean(document.fullscreenElement));
    }
  }

  function jump(start) {
    const video = media.current;
    video.currentTime = start;
    setPosition(start);
    if (video.getBoundingClientRect().bottom > window.innerHeight || video.getBoundingClientRect().top < 0) {
      container.current.scrollIntoView({ block: "center" });
    }
    play();
  }

  const active = chapters.filter(chapter => chapter.start <= position).length - 1;
  const action = ended ? "Replay" : playing ? "Pause" : "Play";
  return (
    <section className="tour transfer-tour" aria-labelledby="tour-title">
      <div className="tour-intro">
        <p className="kicker">10-second demo</p>
        <h2 id="tour-title">Send a transfer</h2>
        <p className="summary">Watch ₹2,500 move from a sample balance to a confirmed payment. Then try it yourself.</p>
        {!failed && <div className="demo-chapters" role="group" aria-label="Video chapters">
          {chapters.map(({ start, title }, index) => (
            <button key={start} type="button" aria-current={active === index ? "step" : undefined} onClick={() => jump(start)}>
              <span>{time(start)}</span>{title}<FiPlay aria-hidden="true" />
            </button>
          ))}
        </div>}
        <div className="demo-next">
          <Link to="/demo" onClick={() => demoMilestone("try")} className="btn-primary-sm">Try a transfer <FiArrowRight /></Link>
          <button className="guide-link" onClick={onGuide}>How to get started</button>
        </div>
      </div>
      <div className="demo-player" ref={container} role="group" aria-label="Transfer demo" tabIndex={-1} onKeyDown={event => {
          if (event.target === container.current && event.key === " ") { event.preventDefault(); toggle(); }
        }}>
        <video ref={media} muted playsInline preload="auto" poster={poster}
          aria-label="Sample transfer of 2,500 rupees to an account ending in 0712"
          onClick={toggle}
          onPlay={() => { setPlaying(true); setEnded(false); }}
          onPause={() => setPlaying(false)}
          onPlaying={() => demoMilestone("playing")}
          onEnded={() => { setEnded(true); demoMilestone("ended"); }}
          onSeeked={e => setEnded(e.currentTarget.ended)}
          onDurationChange={e => {
            if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) setDuration(e.currentTarget.duration);
          }}
          onError={event => { if (event.target === event.currentTarget) setFailed(true); }}>
          <source src={mp4} type="video/mp4" />
          <source src={webm} type="video/webm" onError={() => setFailed(true)} />
        </video>
        {!failed && !playing && <button type="button" className="demo-resume" aria-label={ended ? "Replay video" : "Play video"} onClick={toggle}>
          {ended ? <FiRotateCcw /> : <FiPlay />}
        </button>}
        {failed ? (
          <div className="demo-error" role="alert">Playback unavailable. <a href={mp4}>Open MP4</a></div>
        ) : (
          <div className="demo-controls">
            <button type="button" aria-label={action + " demo"} onClick={toggle}>
              {ended ? <FiRotateCcw /> : playing ? <FiPause /> : <FiPlay />}
            </button>
            <span>{time(position)} / {time(duration)}</span>
            <input type="range" aria-label="Video position" aria-valuetext={time(position) + " of " + time(duration)}
              ref={seek} min="0" max={duration} step="0.01" defaultValue="0"
              onKeyDown={event => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                event.preventDefault();
                const delta = event.key === "ArrowRight" ? 1 : -1;
                media.current.currentTime = Math.max(0, Math.min(duration, media.current.currentTime + delta));
              }}
              onChange={e => { media.current.currentTime = e.target.valueAsNumber; }} />
            <SpeedControl media={media} />
            <button type="button" aria-label={expanded ? "Exit fullscreen" : "Fullscreen"} onClick={fullscreen}>
              {expanded ? <FiMinimize /> : <FiMaximize />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
