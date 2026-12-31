/**
 * Procedural Web Audio ambience for Kerala Tuskers FC campus:
 * - Soft continuous rain hiss scaled smoothly by rain intensity
 * - Subtle gusting wind bed during overcast/monsoon weather
 * - Rolling delayed thunder triggered 1.5–3.0s after lightning flashes
 * Zero external audio files (never causes 404s) and starts muted until tapped.
 */
export function createWeatherAudio() {
  let ctx = null;
  let noiseBuffer = null;
  let rainGain = null;
  let windGain = null;
  let rainFilter = null;
  let windFilter = null;
  let muted = true;
  let initialized = false;
  const pendingTimers = new Set();

  function ensureContext() {
    if (initialized) {
      if (ctx?.state === "suspended") ctx.resume().catch(() => {});
      return Boolean(ctx);
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      // Generate 2-second pink-ish noise buffer
      const length = ctx.sampleRate * 2;
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.85;
      }

      // Rain loop
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 1450;
      rainFilter.Q.value = 0.55;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(ctx.destination);
      rainSrc.start();

      // Wind loop
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = "lowpass";
      windFilter.frequency.value = 260;
      windFilter.Q.value = 1.6;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSrc.start();

      initialized = true;
      return true;
    } catch {
      return false;
    }
  }

  function playThunder(strength = 0.85) {
    if (muted || !ensureContext() || !ctx || !noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(170, now);
    filter.frequency.exponentialRampToValueAtTime(52, now + 3.2);

    const gain = ctx.createGain();
    const peak = Math.min(0.45, 0.28 * strength);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.16);
    gain.gain.exponentialRampToValueAtTime(peak * 0.42, now + 1.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 3.7);
  }

  return {
    get isMuted() {
      return muted;
    },
    unlock() {
      // Safely initialize/resume AudioContext on user gesture; respects muted state gain
      if (!muted) {
        ensureContext();
      } else if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    },
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      if (!muted) {
        ensureContext();
      } else if (ctx && rainGain && windGain) {
        const now = ctx.currentTime;
        rainGain.gain.setTargetAtTime(0, now, 0.12);
        windGain.gain.setTargetAtTime(0, now, 0.12);
      }
      return muted;
    },
    suspend() {
      if (ctx && ctx.state === "running") ctx.suspend().catch(() => {});
    },
    resume() {
      if (!muted && ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (!muted) {
        ensureContext();
      } else if (ctx && rainGain && windGain) {
        const now = ctx.currentTime;
        rainGain.gain.setTargetAtTime(0, now, 0.12);
        windGain.gain.setTargetAtTime(0, now, 0.12);
      }
      return muted;
    },
    update(rainIntensity, windStrength) {
      if (!initialized || !ctx || !rainGain || !windGain) return;
      const now = ctx.currentTime;
      if (muted) {
        rainGain.gain.setTargetAtTime(0, now, 0.15);
        windGain.gain.setTargetAtTime(0, now, 0.15);
        return;
      }
      const targetRain = Math.max(0, Math.min(0.24, rainIntensity * 0.22));
      const targetWind = Math.max(0, Math.min(0.11, (windStrength - 0.8) * 0.042));
      rainGain.gain.setTargetAtTime(targetRain, now, 0.35);
      windGain.gain.setTargetAtTime(targetWind, now, 0.45);
      if (rainFilter) rainFilter.frequency.setTargetAtTime(950 + rainIntensity * 1200, now, 0.4);
      if (windFilter) windFilter.frequency.setTargetAtTime(190 + windStrength * 75, now, 0.5);
    },
    scheduleThunder(delaySeconds, strength = 0.85) {
      const id = window.setTimeout(() => {
        pendingTimers.delete(id);
        playThunder(strength);
      }, delaySeconds * 1000);
      pendingTimers.add(id);
    },
    dispose() {
      for (const id of pendingTimers) window.clearTimeout(id);
      pendingTimers.clear();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
