// Golden Hook Lagoon — sound, synthesized with WebAudio: no audio files, no network.
// Every effect is a few oscillators and a noise burst shaped by envelopes.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(frequency, duration, type, gainValue, slideTo) {
    const audio = ensure();
    if (!audio || muted) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + duration);
    gain.gain.setValueAtTime(gainValue, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration + 0.02);
  }

  function noise(duration, gainValue, lowpass) {
    const audio = ensure();
    if (!audio || muted) return;
    const length = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audio.createGain();
    gain.gain.value = gainValue;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    cast() {
      tone(420, 0.22, 'sine', 0.12, 900);
    },
    splash() {
      noise(0.35, 0.22, 1200);
    },
    nibble() {
      tone(880, 0.08, 'sine', 0.1, 660);
    },
    bite() {
      tone(1200, 0.12, 'square', 0.08, 1500);
      tone(1500, 0.12, 'square', 0.06, 1800);
    },
    hook() {
      tone(300, 0.16, 'triangle', 0.16, 620);
    },
    catch() {
      tone(523, 0.14, 'triangle', 0.14);
      setTimeout(() => tone(659, 0.14, 'triangle', 0.14), 110);
      setTimeout(() => tone(784, 0.24, 'triangle', 0.16), 220);
      noise(0.2, 0.08, 3000);
    },
    snap() {
      noise(0.12, 0.3, 4000);
      tone(180, 0.25, 'sawtooth', 0.12, 60);
    },
    escape() {
      tone(400, 0.3, 'sine', 0.1, 140);
    },
    buy() {
      tone(880, 0.1, 'triangle', 0.12);
      setTimeout(() => tone(1174, 0.16, 'triangle', 0.12), 90);
    },
    click() {
      tone(700, 0.05, 'sine', 0.08);
    },
    dayover() {
      tone(392, 0.3, 'triangle', 0.12);
      setTimeout(() => tone(330, 0.3, 'triangle', 0.12), 240);
      setTimeout(() => tone(262, 0.5, 'triangle', 0.12), 480);
    },
  };
}
