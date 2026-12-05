"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/firebase";
import { readMuted, storeMuted } from "@/lib/road/cinema";

const STOPS = ["Start", "Skills", "SambhavPro", "Connect360", "Real estate", "More work", "Experience", "Speed", "Contact"];

const subscribeSound = (onChange: () => void) => {
  addEventListener("road:sound", onChange);
  return () => removeEventListener("road:sound", onChange);
};

/** Everything around the content: 3D canvas, loader, stop rail and odometer. */
export default function RoadScene() {
  const [load, setLoad] = useState({ percent: 0, message: "Building the road" });
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const startButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const update = (percent: number, message?: string) =>
      setLoad((prev) => ({ percent, message: message ?? prev.message }));
    const finish = (message = "Road is ready") => {
      update(100, message);
      setReady(true);
    };

    update(8, "Loading the 3D engine");
    import("@/lib/road/scene")
      .then(({ startRoad }) => {
        if (!cancelled) cleanup = startRoad({ setLoad: update, ready: () => finish() });
      })
      .catch((error) => {
        console.error("Could not start the 3D road:", error);
        if (!cancelled) finish("The 3D road could not load");
      });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    if (ready) startButton.current?.focus();
  }, [ready]);

  // saved sound preference; the server renders it as on
  const muted = useSyncExternalStore(subscribeSound, readMuted, () => false);

  const toggleSound = () => {
    const next = !muted;
    storeMuted(next);
    dispatchEvent(new CustomEvent("road:sound", { detail: { muted: next } }));
  };

  // one delegated listener so the server-rendered links stay plain <a> tags
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>("a[data-track]");
      if (link) trackEvent("outbound_click", { destination: link.dataset.track, url: link.href });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const start = () => {
    setStarted(true);
    // honour deep links such as /#contact
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
    // the scene plays the entrance only when starting from the top
    dispatchEvent(new CustomEvent("road:start", { detail: { intro: !target } }));
  };

  return (
    <>
      <canvas id="scene" aria-hidden="true" />
      <div id="fallback">
        <p>Your browser could not start WebGL, so the 3D road is hidden. All the content below still works.</p>
      </div>

      <div id="loader" className={started ? "gone" : undefined} role="dialog" aria-label="Loading">
        <div className="load-box">
          <span className="logo">Anup Ashtankar</span>
          <div className="bar">
            <i style={{ width: `${load.percent}%` }} />
          </div>
          <div id="pct">{load.percent}%</div>
          <div className="hint">{load.message}</div>
          <button
            ref={startButton}
            id="startBtn"
            type="button"
            className="btn dark"
            style={{ visibility: ready ? "visible" : "hidden" }}
            onClick={start}
          >
            Start the ride
          </button>
          <div className="hint">Sound on for the full experience. Scroll to ride.</div>
        </div>
      </div>

      <div id="cine" aria-hidden="true">
        <i className="lb top" />
        <i className="lb bottom" />
        <div id="cineSlate" className="slate" />
        <div id="cineTitle" className="title">
          <span className="t1">ANUP ASHTANKAR</span>
          <span className="t2">Full-stack developer · Pune</span>
        </div>
      </div>
      <button type="button" className="cine-skip" onClick={() => dispatchEvent(new Event("road:skip"))}>
        Skip intro
      </button>
      <button type="button" id="soundBtn" aria-pressed={!muted} onClick={toggleSound}>
        {muted ? "Sound off" : "Sound on"}
      </button>

      <div id="odo">
        <span>Odometer</span>
        <b id="km">00.0 km</b>
      </div>
      <nav className="rail" aria-label="Stops" id="rail">
        {STOPS.map((name, i) => (
          <button key={name} type="button" data-go={i} aria-label={name}>
            <span>{name}</span>
            <i />
          </button>
        ))}
      </nav>
    </>
  );
}
