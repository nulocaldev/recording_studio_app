
export interface AudioFile {
  id: string;
  name: string;
  path: string;
  type: 'vocals' | 'instruments';
  duration?: number;
  size?: number;
}

export interface LyricLine {
  text: string;
  startTime: number;
  endTime: number;
  words?: LyricWord[];
}

export interface LyricWord {
  text: string;
  startTime: number;
  endTime: number;
  confidence?: number;
}

export interface TimingData {
  lines: LyricLine[];
  format: 'lines' | 'words' | 'phonemes';
  confidence: number;
  duration: number;
  method?: string; // Processing method used (e.g., "Whisper AI", "Time-based alignment")
}

export interface Project {
  id: number;
  title: string;
  description?: string;
  userId: number;
  vocalsPath?: string;
  instrumentsPath?: string;
  lyrics?: string;
  lyricsFormat: string;
  timingData?: TimingData;
  isProcessed: boolean;
  processingStatus: string;
  settings?: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface Recording {
  id: number;
  projectId: number;
  userId: number;
  title: string;
  audioPath: string;
  videoPath?: string;
  duration?: number;
  settings?: any;
  exportFormat: string;
  aspectRatio: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MixingSettings {
  vocalsVolume: number;
  instrumentsVolume: number;
  masterVolume: number;
  vocalsEnabled: boolean;
  instrumentsEnabled: boolean;
}

export interface VisualTheme {
  id: string;
  name: string;
  background: string;
  textColor: string;
  highlightColor: string;
  fontFamily: string;
  fontSize: number;
  animationType: 'fade' | 'slide' | 'bounce' | 'glow';
}

export interface RecordingSettings {
  inputGain: number;
  monitorLevel: number;
  pitchGuide: boolean;
  metronome: boolean;
  tempo?: number;
  recordingQuality: 'low' | 'medium' | 'high';
}

export interface ExportSettings {
  format: 'mp3' | 'wav' | 'mp4';
  quality: 'low' | 'medium' | 'high';
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:3';
  includeVisuals: boolean;
  theme?: VisualTheme;
}
