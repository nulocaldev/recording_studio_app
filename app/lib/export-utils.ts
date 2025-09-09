
// Audio export utilities

export interface ExportOptions {
  format: 'mp3' | 'wav' | 'ogg';
  quality: 'low' | 'medium' | 'high';
  includeLyrics: boolean;
  includeVocals: boolean;
  includeInstruments: boolean;
}

export async function exportMix(
  vocalsUrl?: string,
  instrumentsUrl?: string,
  options: ExportOptions = {
    format: 'mp3',
    quality: 'high',
    includeLyrics: false,
    includeVocals: true,
    includeInstruments: true
  }
): Promise<Blob> {
  
  // Create audio context for mixing
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  
  let finalBuffer: AudioBuffer | null = null;
  
  try {
    const buffers: AudioBuffer[] = [];
    
    // Load vocals if included
    if (options.includeVocals && vocalsUrl) {
      const vocalsResponse = await fetch(vocalsUrl);
      const vocalsArrayBuffer = await vocalsResponse.arrayBuffer();
      const vocalsBuffer = await audioContext.decodeAudioData(vocalsArrayBuffer);
      buffers.push(vocalsBuffer);
    }
    
    // Load instruments if included
    if (options.includeInstruments && instrumentsUrl) {
      const instrumentsResponse = await fetch(instrumentsUrl);
      const instrumentsArrayBuffer = await instrumentsResponse.arrayBuffer();
      const instrumentsBuffer = await audioContext.decodeAudioData(instrumentsArrayBuffer);
      buffers.push(instrumentsBuffer);
    }
    
    if (buffers.length === 0) {
      throw new Error('No audio tracks selected for export');
    }
    
    // Determine the longest duration
    const maxDuration = Math.max(...buffers.map(buffer => buffer.duration));
    const sampleRate = buffers[0].sampleRate;
    const totalFrames = Math.ceil(maxDuration * sampleRate);
    
    // Create output buffer
    finalBuffer = audioContext.createBuffer(2, totalFrames, sampleRate);
    const leftChannel = finalBuffer.getChannelData(0);
    const rightChannel = finalBuffer.getChannelData(1);
    
    // Mix all buffers
    for (const buffer of buffers) {
      const bufferLeft = buffer.getChannelData(0);
      const bufferRight = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : bufferLeft;
      
      for (let i = 0; i < buffer.length && i < totalFrames; i++) {
        leftChannel[i] += bufferLeft[i];
        rightChannel[i] += bufferRight[i];
      }
    }
    
    // Normalize to prevent clipping
    const maxLeft = Math.max(...Array.from(leftChannel).map(Math.abs));
    const maxRight = Math.max(...Array.from(rightChannel).map(Math.abs));
    const maxPeak = Math.max(maxLeft, maxRight);
    
    if (maxPeak > 1.0) {
      const normalizeGain = 0.95 / maxPeak;
      for (let i = 0; i < totalFrames; i++) {
        leftChannel[i] *= normalizeGain;
        rightChannel[i] *= normalizeGain;
      }
    }
    
    // Convert to WAV format (most compatible)
    const wavBlob = audioBufferToWav(finalBuffer);
    return wavBlob;
    
  } finally {
    await audioContext.close();
  }
}

// Convert AudioBuffer to WAV Blob
function audioBufferToWav(buffer: AudioBuffer): Blob {
  const length = buffer.length * buffer.numberOfChannels * 2 + 44;
  const arrayBuffer = new ArrayBuffer(length);
  const view = new DataView(arrayBuffer);
  const channels: Float32Array[] = [];
  let sample: number;
  let offset = 0;
  let pos = 0;

  // collect channel data
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  // WAV header
  const setUint16 = (data: number) => {
    view.setUint16(pos, data, true);
    pos += 2;
  };

  const setUint32 = (data: number) => {
    view.setUint32(pos, data, true);
    pos += 4;
  };

  // RIFF identifier
  setUint32(0x46464952);
  // file length minus RIFF identifier length and file description length
  setUint32(length - 8);
  // RIFF type
  setUint32(0x45564157);
  // format chunk identifier
  setUint32(0x20746d66);
  // format chunk length
  setUint32(16);
  // sample format (raw)
  setUint16(1);
  // channel count
  setUint16(buffer.numberOfChannels);
  // sample rate
  setUint32(buffer.sampleRate);
  // byte rate (sample rate * block align)
  setUint32(buffer.sampleRate * buffer.numberOfChannels * 2);
  // block align (channel count * bytes per sample)
  setUint16(buffer.numberOfChannels * 2);
  // bits per sample
  setUint16(16);
  // data chunk identifier
  setUint32(0x61746164);
  // data chunk length
  setUint32(buffer.length * buffer.numberOfChannels * 2);

  // write interleaved data
  for (let i = 0; i < buffer.length; i++) {
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      sample = Math.max(-1, Math.min(1, channels[channel][i]));
      view.setInt16(pos, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      pos += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function generateExportFilename(projectTitle: string, options: ExportOptions): string {
  const timestamp = new Date().toISOString().split('T')[0];
  const tracks = [];
  
  if (options.includeVocals) tracks.push('vocals');
  if (options.includeInstruments) tracks.push('instruments');
  
  const trackPart = tracks.length > 0 ? `_${tracks.join('+')}` : '';
  const qualityPart = options.quality !== 'medium' ? `_${options.quality}` : '';
  
  return `${projectTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${timestamp}${trackPart}${qualityPart}.${options.format}`;
}
