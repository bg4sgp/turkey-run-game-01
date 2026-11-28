// Synthesized sound effects with the WebAudio API — no audio files.
// The context is created lazily on the first user gesture; until then
// every call is a silent no-op, which also keeps screenshot scenes quiet.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function unlock() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    const length = context.sampleRate;
    noiseBuffer = context.createBuffer(1, length, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }

  function tone(freq, seconds, type, volume, slideTo, delay) {
    if (!context || muted) return;
    const start = context.currentTime + (delay || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(volume || 0.2, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise(seconds, volume, filterFreq, delay) {
    if (!context || muted || !noiseBuffer) return;
    const start = context.currentTime + (delay || 0);
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume || 0.15, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
    source.stop(start + seconds + 0.02);
  }

  const sounds = {
    corn() {
      tone(880, 0.09, 'triangle', 0.18);
      tone(1318, 0.14, 'triangle', 0.14, null, 0.05);
    },
    gobble() {
      tone(300, 0.07, 'square', 0.1, 180);
      tone(340, 0.07, 'square', 0.1, 190, 0.09);
      tone(280, 0.1, 'square', 0.1, 160, 0.18);
    },
    dash() {
      noise(0.22, 0.16, 900);
    },
    spotted() {
      tone(1175, 0.1, 'square', 0.16);
      tone(1175, 0.16, 'square', 0.16, null, 0.12);
    },
    lost() {
      tone(660, 0.18, 'triangle', 0.14, 440);
    },
    windup() {
      tone(500, 0.3, 'sawtooth', 0.07, 980);
    },
    knife() {
      noise(0.16, 0.14, 2600);
    },
    hit() {
      tone(160, 0.2, 'sine', 0.3, 60);
      noise(0.12, 0.12, 500);
    },
    caught() {
      tone(392, 0.16, 'square', 0.16);
      tone(311, 0.16, 'square', 0.16, null, 0.16);
      tone(233, 0.34, 'square', 0.16, null, 0.32);
    },
    closeCall() {
      tone(784, 0.1, 'triangle', 0.14);
      tone(1047, 0.16, 'triangle', 0.14, null, 0.08);
    },
    ventWarn() {
      noise(0.4, 0.06, 3400);
    },
    ventBlast() {
      noise(0.5, 0.2, 700);
    },
    stageClear() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.16, 'triangle', 0.16, null, i * 0.09));
    },
    won() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.17, null, i * 0.12));
    },
    gameOver() {
      tone(330, 0.3, 'sawtooth', 0.12, 262);
      tone(262, 0.5, 'sawtooth', 0.12, 196, 0.28);
    },
    click() {
      tone(700, 0.06, 'triangle', 0.12);
    },
  };

  function play(name) {
    if (sounds[name]) sounds[name]();
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { unlock, play, toggleMute, isMuted: () => muted };
}
