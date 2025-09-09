
export class AudioProcessor {
  private audioContext: AudioContext | null = null;
  private gainNodes: { [key: string]: GainNode } = {};
  private sources: { [key: string]: MediaElementAudioSourceNode } = {};
  private masterGainNode: GainNode | null = null;

  async initializeAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGainNode = this.audioContext.createGain();
      this.masterGainNode.connect(this.audioContext.destination);
    }
    
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  createAudioElement(audioPath: string, id: string): HTMLAudioElement {
    const audio = new Audio();
    audio.src = audioPath;
    audio.crossOrigin = 'anonymous';
    audio.preload = 'metadata';
    
    return audio;
  }

  connectAudioElement(audio: HTMLAudioElement, id: string) {
    if (!this.audioContext || !this.masterGainNode) return;

    if (this.sources[id]) {
      this.sources[id].disconnect();
    }

    const source = this.audioContext.createMediaElementSource(audio);
    const gainNode = this.audioContext.createGain();
    
    source.connect(gainNode);
    gainNode.connect(this.masterGainNode);
    
    this.sources[id] = source;
    this.gainNodes[id] = gainNode;
  }

  setVolume(id: string, volume: number) {
    if (this.gainNodes[id]) {
      this.gainNodes[id].gain.value = volume;
    }
  }

  setMasterVolume(volume: number) {
    if (this.masterGainNode) {
      this.masterGainNode.gain.value = volume;
    }
  }

  mute(id: string) {
    this.setVolume(id, 0);
  }

  unmute(id: string, volume: number = 1) {
    this.setVolume(id, volume);
  }

  disconnect(id: string) {
    if (this.sources[id]) {
      this.sources[id].disconnect();
      delete this.sources[id];
    }
    if (this.gainNodes[id]) {
      this.gainNodes[id].disconnect();
      delete this.gainNodes[id];
    }
  }

  async getAudioDuration(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.onloadedmetadata = () => {
        resolve(audio.duration);
      };
      audio.onerror = reject;
      audio.src = URL.createObjectURL(file);
    });
  }

  analyzeAudio(audioElement: HTMLAudioElement): AnalyserNode | null {
    if (!this.audioContext) return null;
    
    const analyser = this.audioContext.createAnalyser();
    analyser.fftSize = 2048;
    
    const source = this.audioContext.createMediaElementSource(audioElement);
    source.connect(analyser);
    analyser.connect(this.audioContext.destination);
    
    return analyser;
  }
}

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

export function parseTimeToSeconds(timeStr: string): number {
  const parts = timeStr.split(':');
  if (parts.length === 2) {
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
  }
  return 0;
}

export async function validateAudioFile(file: File): Promise<boolean> {
  const validTypes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg'];
  const maxSize = 100 * 1024 * 1024; // 100MB

  if (!validTypes.includes(file.type)) {
    throw new Error('Invalid file type. Please upload MP3, WAV, or OGG files.');
  }

  if (file.size > maxSize) {
    throw new Error('File too large. Maximum size is 100MB.');
  }

  return true;
}
