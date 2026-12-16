// Sends microphone samples to the page in small blocks. Plain JS, because Vite serves worklet files unchanged.
const BLOCK_SAMPLES = 512;

class CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(BLOCK_SAMPLES);
    this.used = 0;
    // Any message means "flush": send the rest, then null as the end mark.
    this.port.onmessage = () => {
      this.send();
      this.port.postMessage(null);
    };
  }

  send() {
    const samples = this.block.slice(0, this.used);
    this.used = 0;
    this.port.postMessage(samples, [samples.buffer]);
  }

  process([[channel]]) {
    if (channel) {
      if (this.used + channel.length > BLOCK_SAMPLES) this.send();
      this.block.set(channel, this.used);
      this.used += channel.length;
    }
    return true;
  }
}

registerProcessor("voice-capture", CaptureProcessor);
