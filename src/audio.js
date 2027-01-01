/**
 * Procedural Web Audio ambience for Kerala Tuskers FC campus:
 * - Soft continuous rain hiss scaled smoothly by rain intensity
 * - Subtle gusting wind & soft dry-daytime breeze bed
 * - Rolling delayed thunder triggered 1.5–3.0s after lightning flashes
 * - Distance-based P02 Fan Plaza crowd murmur (louder during Fan Parties)
 * - Subtle daytime birdsong chirps & nighttime cricket pulse
 * Zero external audio files (never causes 404s) and starts muted until tapped.
 */
export function createWeatherAudio() {
  let ctx = null;
  let noiseBuffer = null;
  let rainGain = null;
  let windGain = null;
  let crowdGain = null;
  let rainFilter = null;
  let windFilter = null;
  let crowdFilter = null;
  let muted = true;
  let initialized = false;
  let nextBirdTime = 0;
  let nextCricketTime = 0;
  let nextSirenTime = 0;
  let nextStepTime = 0;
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

      // Wind / breeze loop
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

      // Fan Plaza distance-based crowd murmur loop
      const crowdSrc = ctx.createBufferSource();
      crowdSrc.buffer = noiseBuffer;
      crowdSrc.loop = true;
      crowdFilter = ctx.createBiquadFilter();
      crowdFilter.type = "bandpass";
      crowdFilter.frequency.value = 520;
      crowdFilter.Q.value = 1.1;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0;
      crowdSrc.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(ctx.destination);
      crowdSrc.start();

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

  function playBirdChirp() {
    if (muted || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);
    const baseFreq = 2200 + Math.random() * 1100;
    for (let i = 0; i < notes; i++) {
      const t0 = now + i * (0.11 + Math.random() * 0.04);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.28 + Math.random() * 0.14), t0 + 0.06);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, t0 + 0.1);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.016, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.12);
    }
  }

  function playCricketPulse() {
    if (muted || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const freq = 3950 + Math.random() * 380;
    for (let i = 0; i < 3; i++) {
      const t0 = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.0075, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.042);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.05);
    }
  }

  function silenceAll() {
    if (!ctx) return;
    const now = ctx.currentTime;
    rainGain?.gain.setTargetAtTime(0, now, 0.12);
    windGain?.gain.setTargetAtTime(0, now, 0.12);
    crowdGain?.gain.setTargetAtTime(0, now, 0.15);
  }

  return {
    get isMuted() {
      return muted;
    },
    unlock() {
      if (!muted) {
        ensureContext();
      } else if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    },
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      if (!muted) ensureContext();
      else silenceAll();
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
      if (!muted) ensureContext();
      else silenceAll();
      return muted;
    },
    update(rainIntensity, windStrength, ambient = null) {
      if (!initialized || !ctx || !rainGain || !windGain) return;
      const now = ctx.currentTime;
      if (muted || ctx.state !== "running") {
        silenceAll();
        return;
      }
      const isDry = rainIntensity < 0.12;
      const hour = ambient?.hour ?? 10;
      const isDay = hour >= 6.2 && hour <= 18.0;
      const isNight = hour >= 18.6 || hour < 5.75;
      const distPlaza = ambient?.distToPlaza ?? 120;
      const partyActive = Boolean(ambient?.partyActive);

      const targetRain = Math.max(0, Math.min(0.24, rainIntensity * 0.22));
      const breezeBase = isDry ? 0.018 : 0.0;
      const targetWind = Math.max(breezeBase, Math.min(0.11, (windStrength - 0.72) * 0.042));
      rainGain.gain.setTargetAtTime(targetRain, now, 0.35);
      windGain.gain.setTargetAtTime(targetWind, now, 0.45);
      if (rainFilter) rainFilter.frequency.setTargetAtTime(950 + rainIntensity * 1200, now, 0.4);
      if (windFilter) windFilter.frequency.setTargetAtTime(isDry ? 320 : 190 + windStrength * 75, now, 0.5);

      // Distance-based crowd murmur fading smoothly in within ~85m of P02 Fan Plaza
      if (crowdGain) {
        const proximity = Math.max(0, Math.min(1, 1 - distPlaza / 85));
        const weatherFade = Math.max(0.25, 1 - rainIntensity * 0.65);
        const targetCrowd = proximity * proximity * (partyActive ? 0.095 : 0.032) * weatherFade;
        crowdGain.gain.setTargetAtTime(targetCrowd, now, 0.45);
        if (crowdFilter) crowdFilter.frequency.setTargetAtTime(partyActive ? 680 : 480, now, 0.5);
      }

      // Subtle birdsong during dry daytime
      if (isDay && isDry && now >= nextBirdTime) {
        playBirdChirp();
        nextBirdTime = now + 4.5 + Math.random() * 6.5;
      }
      // Subtle crickets at night when rain isn't heavy
      if (isNight && rainIntensity < 0.35 && now >= nextCricketTime) {
        playCricketPulse();
        nextCricketTime = now + 1.4 + Math.random() * 2.2;
      }
    },
    scheduleThunder(delaySeconds, strength = 0.85) {
      const id = window.setTimeout(() => {
        pendingTimers.delete(id);
        playThunder(strength);
      }, delaySeconds * 1000);
      pendingTimers.add(id);
    },
    playCrash(distance = 20) {
      if (muted || !ensureContext() || !ctx || !noiseBuffer || ctx.state !== "running") return;
      const atten = Math.max(0.12, Math.min(1, 1 - distance / 130));
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + 0.42);
      filter.Q.value = 0.9;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.32 * atten, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.58);
    },
    playSirenPulse(distance = 35) {
      if (muted || !ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;
      if (now < nextSirenTime) return;
      nextSirenTime = now + 1.15;
      const atten = Math.max(0, Math.min(1, 1 - distance / 120));
      if (atten <= 0.05) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.linearRampToValueAtTime(920, now + 0.45);
      osc.frequency.linearRampToValueAtTime(640, now + 0.95);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032 * atten, now + 0.08);
      gain.gain.setValueAtTime(0.028 * atten, now + 0.78);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.0);
    },
    playFootstep(sprinting = false) {
      if (muted || !ctx || !noiseBuffer || ctx.state !== "running") return;
      const now = ctx.currentTime;
      if (now < nextStepTime) return;
      nextStepTime = now + (sprinting ? 0.18 : 0.24);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime((sprinting ? 430 : 320) + Math.random() * 110, now);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      const peak = sprinting ? 0.055 : 0.032;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.075);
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
