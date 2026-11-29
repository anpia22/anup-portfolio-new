// The film layer: a grading pass (contrast, teal-and-orange grade, vignette, grain,
// lens fringing, whip-pan blur, flash and fade), and procedural sound effects
// made with Web Audio, so no audio files are downloaded.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** Runs last, on display-ready colours. Animate `whip`, `flash` and `fade` from the scene. */
export function createFilmPass() {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      time: { value: 0 },
      grain: { value: 0.045 },
      vignette: { value: 0.32 },
      fringe: { value: 0.0012 },
      whip: { value: 0 },
      whipDir: { value: new THREE.Vector2(1, 0) },
      flash: { value: 0 },
      fade: { value: 0 },
      grade: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float time, grain, vignette, fringe, whip, flash, fade, grade;
      uniform vec2 whipDir;
      varying vec2 vUv;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 sampleScene(vec2 uv){
        vec2 off=(uv-.5)*fringe*(1.+whip*6.);
        return vec3(texture2D(tDiffuse,uv+off).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-off).b);
      }
      void main(){
        vec3 c;
        if(whip>.01){
          // whip pan: smear along the pan direction
          c=vec3(0.);
          for(int i=0;i<14;i++){float k=float(i)/13.-.5;c+=sampleScene(vUv+whipDir*k*whip*.09);}
          c/=14.;
        } else c=sampleScene(vUv);
        // grade: gentle S-curve, cooler shadows, warmer highlights, a touch more saturation
        float l=dot(c,vec3(.299,.587,.114));
        vec3 g=mix(c,c*c*(3.-2.*c),.32);
        g=mix(g,g*vec3(.9,1.,1.08),(1.-l)*.32);
        g=mix(g,g*vec3(1.07,1.,.9),smoothstep(.45,1.,l)*.3);
        float gl=dot(g,vec3(.299,.587,.114));
        g=mix(vec3(gl),g,1.12);
        c=mix(c,g,grade);
        // vignette
        vec2 v=vUv-.5;
        c*=1.-vignette*smoothstep(.25,.85,length(v*vec2(1.15,1.)));
        // grain, stronger in the shadows like film
        float n=hash(vUv*vec2(1931.,1453.)+fract(time*7.31))-.5;
        c+=n*grain*(1.2-l);
        c=mix(c,vec3(1.),flash);
        c=mix(c,vec3(0.),fade);
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
      }`,
  });
  return pass;
}

const STORAGE_KEY = 'road-sound';

export function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'off';
  } catch {
    return false;
  }
}

export function storeMuted(muted) {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? 'off' : 'on');
  } catch {
    // private window or blocked storage: the toggle still works for this visit
  }
}

/** Procedural sound effects. Nothing plays until `unlock()` runs inside a click. */
export function createSound() {
  let ctx = null;
  let master = null;
  let noise = null;
  let drone = null;
  let muted = readMuted();

  function unlock() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      master.connect(limiter).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  const live = () => ctx && !muted;

  function noiseSource() {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    return source;
  }

  function envelope(gain, at, peak, attack, release) {
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.05);
    },
    /** air rushing past the lens, for whip pans and cuts */
    whoosh(strength = 1) {
      if (!live()) return;
      const t = ctx.currentTime;
      const source = noiseSource();
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(300, t);
      filter.frequency.exponentialRampToValueAtTime(2600, t + 0.18);
      filter.frequency.exponentialRampToValueAtTime(500, t + 0.42);
      const gain = ctx.createGain();
      envelope(gain, t, 0.35 * strength, 0.08, 0.36);
      source.connect(filter).connect(gain).connect(master);
      source.start(t);
      source.stop(t + 0.5);
    },
    /** deep cinematic hit for the title */
    boom(strength = 1) {
      if (!live()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 1.4);
      const gain = ctx.createGain();
      envelope(gain, t, 0.9 * strength, 0.01, 2.2);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + 2.4);
      // the impact on top
      const source = noiseSource();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(120, t + 0.6);
      const hit = ctx.createGain();
      envelope(hit, t, 0.5 * strength, 0.005, 0.7);
      source.connect(filter).connect(hit).connect(master);
      source.start(t);
      source.stop(t + 0.8);
    },
    /** switch click, for the headlamp */
    click() {
      if (!live()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1800, t);
      osc.frequency.exponentialRampToValueAtTime(400, t + 0.04);
      const gain = ctx.createGain();
      envelope(gain, t, 0.12, 0.002, 0.06);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + 0.1);
    },
    /** rising sweep that builds into the title hit */
    riser(seconds) {
      if (!live()) return;
      const t = ctx.currentTime;
      const source = noiseSource();
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 3;
      filter.frequency.setValueAtTime(200, t);
      filter.frequency.exponentialRampToValueAtTime(5000, t + seconds);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.28, t + seconds);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds + 0.05);
      source.connect(filter).connect(gain).connect(master);
      source.start(t);
      source.stop(t + seconds + 0.1);
    },
    /** low pad and wind under the entrance */
    drone(on) {
      if (!ctx) return;
      const t = ctx.currentTime;
      if (on && !drone) {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.22, t + 2.5);
        const voices = [55, 82.4, 110.2].map((f, i) => {
          const osc = ctx.createOscillator();
          osc.type = i ? 'triangle' : 'sine';
          osc.frequency.value = f;
          osc.detune.value = (i - 1) * 6;
          osc.connect(gain);
          osc.start(t);
          return osc;
        });
        const wind = noiseSource();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        const windGain = ctx.createGain();
        windGain.gain.value = 0.25;
        wind.connect(filter).connect(windGain).connect(gain);
        wind.start(t);
        gain.connect(master);
        drone = { gain, sources: [...voices, wind] };
      } else if (!on && drone) {
        const { gain, sources } = drone;
        gain.gain.setTargetAtTime(0.0001, t, 0.6);
        sources.forEach((s) => s.stop(t + 3));
        drone = null;
      }
    },
    dispose() {
      ctx?.close();
    },
  };
}
