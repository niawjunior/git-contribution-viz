class AudioManager {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private enabled = false;

  init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = 0.3;
    this.gainNode.connect(this.ctx.destination);
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled && !this.ctx) {
      this.init();
    }
  }

  async preload(name: string, url: string) {
    if (!this.ctx) this.init();
    if (!this.ctx) return;

    try {
      const res = await fetch(url);
      const array = await res.arrayBuffer();
      this.buffers.set(name, await this.ctx.decodeAudioData(array));
    } catch {
      // Silently fail - audio is optional
    }
  }

  play(name: string, volume = 1.0) {
    if (!this.enabled || !this.ctx || !this.gainNode) return;
    const buf = this.buffers.get(name);
    if (!buf) {
      // Generate a simple beep if no audio file loaded
      this.playTone(name, volume);
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain).connect(this.gainNode);
    src.start();
  }

  // Procedural sound generation as fallback
  private playTone(type: string, volume: number) {
    if (!this.ctx || !this.gainNode) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    switch (type) {
      case "commit":
        osc.type = "sine";
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(volume * 0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
        osc.connect(gain).connect(this.gainNode);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
        break;

      case "levelup":
        osc.type = "sine";
        osc.frequency.setValueAtTime(523, this.ctx.currentTime);
        osc.frequency.setValueAtTime(659, this.ctx.currentTime + 0.1);
        osc.frequency.setValueAtTime(784, this.ctx.currentTime + 0.2);
        osc.frequency.setValueAtTime(1047, this.ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(volume * 0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
        osc.connect(gain).connect(this.gainNode);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.5);
        break;

      case "achievement":
        // Fanfare: two quick ascending notes
        osc.type = "triangle";
        osc.frequency.setValueAtTime(587, this.ctx.currentTime);
        osc.frequency.setValueAtTime(880, this.ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(volume * 0.12, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
        osc.connect(gain).connect(this.gainNode);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.4);
        break;

      case "ageup":
        // Epic ascending C major chord: C-E-G-C with longer duration
        osc.type = "sine";
        osc.frequency.setValueAtTime(262, this.ctx.currentTime);
        osc.frequency.setValueAtTime(330, this.ctx.currentTime + 0.15);
        osc.frequency.setValueAtTime(392, this.ctx.currentTime + 0.3);
        osc.frequency.setValueAtTime(523, this.ctx.currentTime + 0.45);
        osc.frequency.setValueAtTime(784, this.ctx.currentTime + 0.6);
        gain.gain.setValueAtTime(volume * 0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);
        osc.connect(gain).connect(this.gainNode);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.8);
        break;

      case "territory":
        // Quick drum-like thump
        osc.type = "sine";
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(volume * 0.08, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
        osc.connect(gain).connect(this.gainNode);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.15);
        break;

      default:
        // Generic click
        osc.type = "sine";
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        gain.gain.setValueAtTime(volume * 0.05, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
        osc.connect(gain).connect(this.gainNode);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }
  }

  setMasterVolume(v: number) {
    if (this.gainNode) this.gainNode.gain.value = v;
  }
}

export const audioManager = new AudioManager();
