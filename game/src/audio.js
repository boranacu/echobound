// Original procedural audio: no samples, no network, just Web Audio synthesis.
// The context starts on the first user gesture, as browsers require.
export class AudioEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicNodes = [];
    this.musicTimer = null;
    this.realm = null;
    this.muted = settings.muted;
  }

  setSettings(s) {
    this.settings = s;
    this.muted = s.muted;
    if (this.master) {
      this.master.gain.value = s.muted ? 0 : s.master;
      this.musicGain.gain.value = s.music;
      this.sfxGain.gain.value = s.sfx;
    }
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.settings.master;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.settings.music;
    this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.settings.sfx;
    this.sfxGain.connect(this.master);
    this.noiseBuffer = this.makeNoise();
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 1.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  tone({ freq = 220, type = 'sine', dur = 0.3, gain = 0.1, attack = 0.01, release = null, detune = 0, dest = null, when = 0 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + (release ?? 0));
    osc.connect(g);
    g.connect(dest ?? this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + (release ?? 0) + 0.05);
  }

  noise({ dur = 0.2, gain = 0.08, freq = 1200, q = 0.7, when = 0 }) {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(this.sfxGain);
    src.start(t); src.stop(t + dur);
  }

  sfx(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'click': this.tone({ freq: 520, type: 'triangle', dur: 0.05, gain: 0.05 }); break;
      case 'draw': this.noise({ dur: 0.08, gain: 0.03, freq: 2400 }); this.tone({ freq: 700, type: 'sine', dur: 0.06, gain: 0.03 }); break;
      case 'select': this.tone({ freq: 440, type: 'triangle', dur: 0.08, gain: 0.05 }); break;
      case 'play': [330, 440, 550].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.12, gain: 0.05, when: i * 0.03 })); break;
      case 'hit': this.noise({ dur: 0.16, gain: 0.12, freq: 240 }); this.tone({ freq: 90, type: 'sawtooth', dur: 0.12, gain: 0.08 }); break;
      case 'block': [180, 240].forEach((f, i) => this.tone({ freq: f, type: 'square', dur: 0.14, gain: 0.04, when: i * 0.02 })); break;
      case 'heal': [523, 659, 784].forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: 0.35, gain: 0.05, when: i * 0.06 })); break;
      case 'status': this.tone({ freq: 320, type: 'sawtooth', dur: 0.15, gain: 0.035 }); break;
      case 'resonance': [261, 329, 392, 523, 659].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.5, gain: 0.07, when: i * 0.05 })); this.noise({ dur: 0.5, gain: 0.05, freq: 3200 }); break;
      case 'gold': [880, 1175].forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: 0.18, gain: 0.05, when: i * 0.07 })); break;
      case 'ability': [196, 294, 392, 588].forEach((f, i) => this.tone({ freq: f, type: 'sawtooth', dur: 0.35, gain: 0.05, when: i * 0.04 })); break;
      case 'victory': [392, 523, 659, 784, 1046].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.7, gain: 0.08, when: i * 0.12 })); break;
      case 'defeat': [196, 165, 131, 98].forEach((f, i) => this.tone({ freq: f, type: 'sawtooth', dur: 0.9, gain: 0.05, when: i * 0.18 })); break;
      case 'evolve': [330, 415, 494, 659, 830].forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: 0.5, gain: 0.06, when: i * 0.08 })); break;
      default: this.tone({ freq: 300, type: 'sine', dur: 0.08, gain: 0.03 });
    }
  }

  startMusic(realmId = 'menu') {
    this.unlock();
    if (!this.ctx) return;
    if (this.realm === realmId && this.musicTimer) return;
    this.stopMusic();
    this.realm = realmId;
    const scales = {
      menu: [110, 164.81, 220, 261.63, 329.63],
      ashen: [98, 146.83, 196, 233.08, 293.66],
      frozen: [110, 165, 220, 277.18, 329.63],
      hollow: [87.31, 130.81, 174.61, 220, 261.63],
      fractured: [103.83, 155.56, 207.65, 246.94, 311.13],
      combat: [123.47, 185, 246.94, 293.66, 369.99],
    };
    const scale = scales[realmId] ?? scales.menu;
    const play = () => {
      if (!this.ctx || this.muted) return;
      const root = scale[Math.floor(Math.random() * scale.length)];
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      osc.type = 'sine'; osc.frequency.value = root;
      osc2.type = 'triangle'; osc2.frequency.value = root * 1.5; osc2.detune.value = 7;
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.03, this.ctx.currentTime + 3);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 8);
      osc.connect(filter); osc2.connect(filter); filter.connect(gain); gain.connect(this.musicGain);
      osc.start(); osc2.start(); osc.stop(this.ctx.currentTime + 8.5); osc2.stop(this.ctx.currentTime + 8.5);
    };
    play();
    this.musicTimer = setInterval(play, 7000);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.realm = null;
  }
}
