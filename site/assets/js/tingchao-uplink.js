/** Fixed 192-sample packets. Direct 48 kHz / 4 ms, relay 24 kHz / 8 ms.
 * Sequence and capture clock precede the signed 16-bit samples. */
class Uplink extends AudioWorkletProcessor {
  packet = new ArrayBuffer(776);
  frame = new Int16Array(this.packet, 8, 192);
  previous = new Int16Array(this.packet, 392);
  hasPrevious = false;
  header = new Uint32Array(this.packet, 0, 2);
  rate = 48000;
  sequence = 0;
  at = 0;
  active = false;
  phase = 0;
  sum = 0;
  constructor() {
    super();
    this.port.onmessage = ({ data }) => {
      this.backup = data.backup && data.rate === 48000;
      if (this.active === data.active && this.rate === data.rate) return;
      this.active = data.active;
      this.rate = data.rate;
      this.hasPrevious = false;
      this.previous.fill(0);
      this.phase = this.sum = this.at = 0;
    };
  }
  process(inputs) {
    const input = inputs[0][0];
    if (!this.active || !input) return true;
    for (let i = 0; i < input.length; i++) {
      // Integrate the fractional part at each output boundary, preserving
      // the clock across render quanta even on 44.1 kHz devices.
      let remaining = this.rate;
      while (remaining > 0) {
        const weight = Math.min(sampleRate - this.phase, remaining);
        this.sum += input[i] * weight;
        this.phase += weight;
        remaining -= weight;
        if (this.phase >= sampleRate) {
          this.frame[this.at++] = Math.max(-32768, Math.min(32767, (this.sum * 32768) / sampleRate));
          this.phase = this.sum = 0;
          if (this.at === 192) {
            this.header[0] = ++this.sequence;
            this.header[1] = Math.round(currentTime * 1000 + (1000 * (i + 1)) / sampleRate);
            // The port clones synchronously. Never carry samples across a
            // mute or route change, or append redundancy on a reliable relay.
            this.port.postMessage(this.backup && this.hasPrevious ? this.packet : this.packet.slice(0, 392));
            if (this.backup) this.previous.set(this.frame);
            this.hasPrevious = this.backup;
            this.at = 0;
          }
        }
      }
    }
    return true;
  }
}
registerProcessor("tingchao-uplink", Uplink);
