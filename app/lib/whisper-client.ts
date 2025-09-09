
// Real Whisper AI integration for lyrics synchronization

export interface WhisperWord {
  text: string;
  start: number;
  end: number;
  confidence: number;
}

export interface WhisperResponse {
  success: boolean;
  words: WhisperWord[];
  full_text: string;
  duration: number;
  word_count: number;
  average_confidence: number;
  language: string;
  processing_time: string;
  model_used: string;
  error?: string;
}

const WHISPER_BASE_URL = process.env.NEXT_PUBLIC_WHISPER_BACKEND_URL || 'http://localhost:5000';

export class WhisperClient {
  private baseUrl: string;
  
  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || WHISPER_BASE_URL;
  }
  
  /**
   * Check if Whisper backend is available
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      const data = await response.json();
      return response.ok && data.model_loaded;
    } catch (error) {
      console.error('Whisper health check failed:', error);
      return false;
    }
  }
  
  /**
   * Transcribe audio with word-level timestamps
   */
  async transcribeAudio(
    audioUrl: string, 
    options: {
      language?: string;
      lyricsHint?: string;
      onProgress?: (progress: number) => void;
    } = {}
  ): Promise<WhisperResponse> {
    try {
      // Download audio file
      options.onProgress?.(10);
      const audioResponse = await fetch(audioUrl);
      if (!audioResponse.ok) {
        throw new Error('Failed to download audio file');
      }
      
      const audioBlob = await audioResponse.blob();
      options.onProgress?.(30);
      
      // Prepare form data
      const formData = new FormData();
      formData.append('audio', audioBlob, 'audio.wav');
      
      if (options.language) {
        formData.append('language', options.language);
      }
      
      if (options.lyricsHint) {
        formData.append('lyrics_hint', options.lyricsHint);
      }
      
      options.onProgress?.(50);
      
      // Send to Whisper backend
      const response = await fetch(`${this.baseUrl}/transcribe`, {
        method: 'POST',
        body: formData,
      });
      
      options.onProgress?.(90);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }
      
      const result: WhisperResponse = await response.json();
      options.onProgress?.(100);
      
      return result;
      
    } catch (error) {
      console.error('Whisper transcription failed:', error);
      throw error;
    }
  }
  
  /**
   * Get available models
   */
  async getAvailableModels(): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/models`);
      return await response.json();
    } catch (error) {
      console.error('Failed to get models:', error);
      return null;
    }
  }
}

// Singleton instance
export const whisperClient = new WhisperClient();

/**
 * Process audio with Whisper AI and return word-level timing data
 */
export async function processAudioWithWhisper(
  audioUrl: string,
  lyrics: string = '',
  onProgress?: (progress: number) => void
): Promise<{
  words: WhisperWord[];
  duration: number;
  confidence: number;
  method: string;
}> {
  
  // Check if backend is available
  const isHealthy = await whisperClient.healthCheck();
  if (!isHealthy) {
    throw new Error('Whisper backend is not available');
  }
  
  // Process with real Whisper AI
  const result = await whisperClient.transcribeAudio(audioUrl, {
    language: 'en',
    lyricsHint: lyrics,
    onProgress
  });
  
  if (!result.success) {
    throw new Error(result.error || 'Whisper transcription failed');
  }
  
  return {
    words: result.words,
    duration: result.duration,
    confidence: result.average_confidence,
    method: `Whisper ${result.model_used}`
  };
}

/**
 * Align lyrics with Whisper transcription for better synchronization
 */
export function alignLyricsWithWhisper(
  lyrics: string,
  whisperWords: WhisperWord[]
): Array<{
  text: string;
  start: number;
  end: number;
  confidence: number;
  type: 'word' | 'line';
}> {
  
  const lyricsLines = lyrics.split('\n').filter(line => line.trim());
  const alignedData: Array<{
    text: string;
    start: number;
    end: number;
    confidence: number;
    type: 'word' | 'line';
  }> = [];
  
  let currentWordIndex = 0;
  
  for (const line of lyricsLines) {
    const lineWords = line.trim().split(/\s+/);
    const lineStart = whisperWords[currentWordIndex]?.start || 0;
    let lineEnd = lineStart;
    
    // Process words in this line
    for (const word of lineWords) {
      if (currentWordIndex < whisperWords.length) {
        const whisperWord = whisperWords[currentWordIndex];
        alignedData.push({
          text: word,
          start: whisperWord.start,
          end: whisperWord.end,
          confidence: whisperWord.confidence,
          type: 'word'
        });
        lineEnd = whisperWord.end;
        currentWordIndex++;
      } else {
        // Fallback for remaining words
        const estimatedStart = lineEnd;
        const estimatedEnd = estimatedStart + 0.5;
        alignedData.push({
          text: word,
          start: estimatedStart,
          end: estimatedEnd,
          confidence: 0.5,
          type: 'word'
        });
        lineEnd = estimatedEnd;
      }
    }
    
    // Add line marker
    alignedData.push({
      text: line,
      start: lineStart,
      end: lineEnd,
      confidence: lineWords.length > 0 ? 
        alignedData.slice(-lineWords.length).reduce((sum, w) => sum + w.confidence, 0) / lineWords.length : 
        0.8,
      type: 'line'
    });
  }
  
  return alignedData;
}

/**
 * Format timing data for karaoke display
 */
export function formatForKaraoke(alignedData: ReturnType<typeof alignLyricsWithWhisper>) {
  return alignedData
    .filter(item => item.type === 'word')
    .map(word => ({
      word: word.text,
      startTime: word.start,
      endTime: word.end,
      confidence: word.confidence
    }));
}
