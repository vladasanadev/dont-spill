// All cues go through the game's SFX bus and master volume.
export class DeliverySounds {
  constructor(audio) {
    this.audio = audio;
  }

  tone(hz, endHz, duration, volume, delay = 0) {
    const { ctx, sfxBus } = this.audio;
    if (!ctx || !sfxBus || ctx.state !== 'running') return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(endHz, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(sfxBus);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  gust() {
    const { ctx, sfxBus } = this.audio;
    if (!ctx || !sfxBus || ctx.state !== 'running') return;
    if (this.noiseContext !== ctx) {
      this.noiseContext = ctx;
      this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.8), ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const now = ctx.currentTime,
      source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = this.noise;
    filter.type = 'bandpass';
    filter.Q.value = 0.85;
    filter.frequency.setValueAtTime(560, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.26);
    filter.frequency.exponentialRampToValueAtTime(640, now + 0.78);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.21, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
    source.connect(filter).connect(gain).connect(sfxBus);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    source.start(now);
  }

  slosh(fillFraction) {
    this.tone(380 + 120 * fillFraction, 165, 0.13, 0.075);
    this.tone(260, 410, 0.1, 0.045, 0.1);
  }

  paid(retained) {
    const notes = retained >= 0.85 ? [587.33, 739.99, 880, 1174.66] : [523.25, 659.25, 783.99];
    notes.forEach((hz, i) => {
      this.tone(hz, hz * 0.997, 0.34, 0.105, i * 0.095);
      this.tone(hz * 2.01, hz * 2, 0.12, 0.028, i * 0.095);
    });
  }
}
