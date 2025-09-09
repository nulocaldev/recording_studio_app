
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { TimingData, LyricLine, LyricWord } from '@/lib/types';

export const dynamic = 'force-dynamic';

// Process lyrics with alignment (server-side safe)
async function processLyricsWithAI(
  lyrics: string,
  whisperWords?: Array<{text: string, start: number, end: number, confidence: number}>,
  duration?: number,
  vocalsUrl?: string,
  instrumentsUrl?: string,
  method?: string
): Promise<TimingData> {
  
  // If we have Whisper words from AI processing, use them
  if (whisperWords && whisperWords.length > 0 && duration) {
    console.log(`Processing lyrics with ${whisperWords.length} Whisper words using ${method}`);
    
    const alignedLines = alignLyricsWithWhisperWords(lyrics, whisperWords, duration);
    
    return {
      lines: alignedLines,
      format: 'words',
      confidence: whisperWords.reduce((sum, w) => sum + w.confidence, 0) / whisperWords.length,
      duration: duration,
      method: method || 'Whisper AI'
    };
  }

  // Fallback: Get audio duration and use time-based alignment
  let actualDuration = 180; // Default fallback
  
  if (vocalsUrl || instrumentsUrl) {
    try {
      const audioUrl = vocalsUrl || instrumentsUrl;
      console.log('Getting audio duration for time-based alignment...');
      const audioResponse = await fetch(audioUrl!);
      const audioBuffer = await audioResponse.arrayBuffer();
      
      // Use a simpler approach for server-side duration extraction
      // This avoids the Web Audio API issues on server
      actualDuration = Math.max(180, audioBuffer.byteLength / (44100 * 2 * 2)); // Rough estimate
      
    } catch (durationError) {
      console.warn('Could not determine audio duration, using fallback');
    }
  }
  
  console.log(`Using time-based alignment with duration: ${actualDuration}s`);
  
  // Time-based alignment fallback
  const lines = lyrics.split('\n').filter(line => line.trim());
  const timePerLine = actualDuration / lines.length;
  
  const processedLines: LyricLine[] = lines.map((line, index) => {
    const startTime = index * timePerLine;
    const endTime = (index + 1) * timePerLine;
    
    if (line.trim().match(/^\[.*\]$/)) {
      return {
        text: line.trim(),
        startTime,
        endTime,
        words: []
      };
    }
    
    const words = line.split(/\s+/).filter(word => word.trim());
    const timePerWord = (endTime - startTime) / words.length;
    
    const processedWords: LyricWord[] = words.map((word, wordIndex) => ({
      text: word,
      startTime: startTime + (wordIndex * timePerWord),
      endTime: startTime + ((wordIndex + 1) * timePerWord),
      confidence: 0.5
    }));
    
    return {
      text: line,
      startTime,
      endTime,
      words: processedWords
    };
  });

  return {
    lines: processedLines,
    format: 'words',
    confidence: 0.5,
    duration: actualDuration,
    method: method || 'Time-based alignment'
  };
}

// Advanced AI-powered lyrics alignment using real Whisper words with confidence scores
function alignLyricsWithWhisperWords(
  lyrics: string,
  whisperWords: Array<{text: string, start: number, end: number, confidence: number}>,
  duration: number
): LyricLine[] {
  
  const lines = lyrics.split('\n').filter(line => line.trim());
  const processedLines: LyricLine[] = [];
  
  if (whisperWords.length === 0) {
    console.warn('No Whisper words available, using time-based fallback');
    return lines.map((line, index) => ({
      text: line,
      startTime: (index / lines.length) * duration,
      endTime: ((index + 1) / lines.length) * duration,
      words: []
    }));
  }
  
  console.log(`Aligning ${lines.length} lyrics lines with ${whisperWords.length} Whisper words`);
  
  let currentWhisperIndex = 0;
  
  for (const line of lines) {
    // Skip metadata lines
    if (line.trim().match(/^\[.*\]$/)) {
      processedLines.push({
        text: line.trim(),
        startTime: currentWhisperIndex < whisperWords.length ? whisperWords[currentWhisperIndex].start : 0,
        endTime: currentWhisperIndex < whisperWords.length ? whisperWords[currentWhisperIndex].end : 1,
        words: []
      });
      continue;
    }
    
    const lyricsWords = line.split(/\s+/).filter(word => word.trim());
    const lineWords: LyricWord[] = [];
    const lineStartIndex = currentWhisperIndex;
    
    // Try to match lyrics words with Whisper words
    for (const lyricsWord of lyricsWords) {
      if (currentWhisperIndex < whisperWords.length) {
        const whisperWord = whisperWords[currentWhisperIndex];
        
        // Use Whisper timing and confidence
        lineWords.push({
          text: lyricsWord, // Keep original lyrics text
          startTime: whisperWord.start,
          endTime: whisperWord.end,
          confidence: whisperWord.confidence
        });
        
        currentWhisperIndex++;
      } else {
        // Fallback for remaining words
        const previousWord = lineWords[lineWords.length - 1];
        const estimatedStart = previousWord ? previousWord.endTime : 0;
        lineWords.push({
          text: lyricsWord,
          startTime: estimatedStart,
          endTime: estimatedStart + 0.5,
          confidence: 0.5
        });
      }
    }
    
    // Calculate line timing from words
    const lineStartTime = lineWords.length > 0 ? lineWords[0].startTime : 0;
    const lineEndTime = lineWords.length > 0 ? lineWords[lineWords.length - 1].endTime : lineStartTime + 1;
    
    processedLines.push({
      text: line,
      startTime: lineStartTime,
      endTime: lineEndTime,
      words: lineWords
    });
    
    console.log(`Line "${line}" aligned with ${lineWords.length} words (${lineStartTime.toFixed(2)}s - ${lineEndTime.toFixed(2)}s)`);
  }
  
  return processedLines;
}

// Legacy: Real AI-powered lyrics alignment using Whisper transcription
function alignLyricsWithTranscription(
  lyrics: string, 
  whisperWords: Array<{text: string, start: number, end: number}>, 
  duration: number
): LyricLine[] {
  
  const lines = lyrics.split('\n').filter(line => line.trim());
  const processedLines: LyricLine[] = [];
  
  // If no Whisper words, fall back to time-based alignment
  if (whisperWords.length === 0) {
    console.warn('No Whisper transcription available, using time-based fallback');
    const timePerLine = duration / lines.length;
    
    return lines.map((line, index) => {
      const startTime = index * timePerLine;
      const endTime = (index + 1) * timePerLine;
      
      if (line.trim().match(/^\[.*\]$/)) {
        return {
          text: line.trim(),
          startTime,
          endTime,
          words: []
        };
      }
      
      const words = line.split(/\s+/).filter(word => word.trim());
      const timePerWord = (endTime - startTime) / words.length;
      
      const processedWords: LyricWord[] = words.map((word, wordIndex) => ({
        text: word,
        startTime: startTime + (wordIndex * timePerWord),
        endTime: startTime + ((wordIndex + 1) * timePerWord),
        confidence: 0.5
      }));
      
      return {
        text: line,
        startTime,
        endTime,
        words: processedWords
      };
    });
  }

  // Create a text similarity function for word matching
  const calculateSimilarity = (word1: string, word2: string): number => {
    const clean1 = word1.toLowerCase().replace(/[^\w]/g, '');
    const clean2 = word2.toLowerCase().replace(/[^\w]/g, '');
    
    if (clean1 === clean2) return 1.0;
    if (clean1.includes(clean2) || clean2.includes(clean1)) return 0.8;
    
    // Simple Levenshtein distance-based similarity
    const maxLen = Math.max(clean1.length, clean2.length);
    const distance = levenshteinDistance(clean1, clean2);
    return Math.max(0, (maxLen - distance) / maxLen);
  };

  // Track which Whisper words have been used
  let whisperIndex = 0;
  
  for (const line of lines) {
    // Handle structure tags like [Verse 1], [Chorus]
    if (line.trim().match(/^\[.*\]$/)) {
      // Use timing from surrounding lyrics or current position
      const estimatedTime = whisperIndex < whisperWords.length 
        ? whisperWords[whisperIndex].start 
        : (processedLines.length * duration / lines.length);
      
      processedLines.push({
        text: line.trim(),
        startTime: estimatedTime,
        endTime: estimatedTime + 1, // 1 second for structure tags
        words: []
      });
      continue;
    }

    const lyricWords = line.split(/\s+/).filter(word => word.trim());
    const alignedWords: LyricWord[] = [];
    let lineStartTime = whisperIndex < whisperWords.length ? whisperWords[whisperIndex].start : duration;
    let lineEndTime = lineStartTime;

    // Try to match lyric words with Whisper transcription
    for (let i = 0; i < lyricWords.length; i++) {
      const lyricWord = lyricWords[i];
      let bestMatch = null;
      let bestSimilarity = 0;
      let bestIndex = whisperIndex;

      // Look ahead in Whisper words for matches (within reasonable range)
      for (let j = whisperIndex; j < Math.min(whisperIndex + 10, whisperWords.length); j++) {
        const similarity = calculateSimilarity(lyricWord, whisperWords[j].text);
        if (similarity > bestSimilarity && similarity > 0.6) { // 60% similarity threshold
          bestMatch = whisperWords[j];
          bestSimilarity = similarity;
          bestIndex = j;
        }
      }

      if (bestMatch) {
        alignedWords.push({
          text: lyricWord,
          startTime: bestMatch.start,
          endTime: bestMatch.end,
          confidence: bestSimilarity
        });
        
        if (i === 0) lineStartTime = bestMatch.start;
        lineEndTime = bestMatch.end;
        whisperIndex = bestIndex + 1;
      } else {
        // No match found, estimate timing
        const wordDuration = 0.5; // Default 0.5 seconds per word
        const estimatedStart = alignedWords.length > 0 
          ? alignedWords[alignedWords.length - 1].endTime 
          : lineStartTime;
        
        alignedWords.push({
          text: lyricWord,
          startTime: estimatedStart,
          endTime: estimatedStart + wordDuration,
          confidence: 0.3 // Low confidence for estimated timing
        });
        
        if (i === 0) lineStartTime = estimatedStart;
        lineEndTime = estimatedStart + wordDuration;
      }
    }

    processedLines.push({
      text: line,
      startTime: lineStartTime,
      endTime: lineEndTime,
      words: alignedWords
    });
  }

  return processedLines;
}

// Levenshtein distance for text similarity
function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[str2.length][str1.length];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      lyrics, 
      vocalsUrl, 
      instrumentsUrl, 
      projectTitle, 
      projectDescription
    } = body;

    if (!lyrics || !lyrics.trim()) {
      return NextResponse.json({ error: 'Lyrics are required' }, { status: 400 });
    }

    if (!vocalsUrl && !instrumentsUrl) {
      return NextResponse.json({ error: 'At least one audio file is required' }, { status: 400 });
    }

    console.log('Processing lyrics with AI synchronization...');
    
    // Try to use real Whisper AI first
    let whisperResult = null;
    const audioUrl = vocalsUrl || instrumentsUrl;
    
    if (audioUrl) {
      try {
        // Import Whisper client
        const { processAudioWithWhisper } = await import('@/lib/whisper-client');
        
        console.log('Attempting Whisper AI processing...');
        whisperResult = await processAudioWithWhisper(audioUrl, lyrics);
        console.log(`✅ Whisper processing successful: ${whisperResult.words.length} words`);
        
      } catch (whisperError) {
        console.warn('Whisper processing failed, using fallback:', whisperError);
        whisperResult = null;
      }
    }
    
    // Process lyrics with AI (real Whisper data or time-based fallback)
    const timingData = await processLyricsWithAI(
      lyrics,
      whisperResult?.words,
      whisperResult?.duration,
      vocalsUrl,
      instrumentsUrl,
      whisperResult?.method || 'Time-based fallback'
    );
    
    // Create project in database
    const project = await db.project.create({
      data: {
        title: projectTitle || 'New Project',
        description: projectDescription,
        userId: 1, // Temporary user ID - in real app, get from session
        vocalsPath: vocalsUrl,
        instrumentsPath: instrumentsUrl,
        lyrics,
        lyricsFormat: 'words',
        timingData: timingData as any,
        isProcessed: true,
        processingStatus: 'completed',
        settings: {
          vocalsVolume: 0.8,
          instrumentsVolume: 0.8,
          masterVolume: 0.9,
          vocalsEnabled: true,
          instrumentsEnabled: true
        }
      }
    });

    // Save individual timing entries
    const timingEntries: any[] = [];
    timingData.lines.forEach((line, lineIndex) => {
      // Line-level timing
      timingEntries.push({
        projectId: project.id,
        lineIndex,
        wordIndex: null,
        text: line.text,
        startTime: line.startTime,
        endTime: line.endTime,
        confidence: 0.9
      });

      // Word-level timing
      line.words?.forEach((word, wordIndex) => {
        timingEntries.push({
          projectId: project.id,
          lineIndex,
          wordIndex,
          text: word.text,
          startTime: word.startTime,
          endTime: word.endTime,
          confidence: word.confidence || 0.85
        });
      });
    });

    await db.lyricsTiming.createMany({
      data: timingEntries
    });

    console.log('Lyrics processing completed successfully');

    return NextResponse.json({
      success: true,
      project: {
        id: project.id,
        title: project.title,
        description: project.description,
        isProcessed: project.isProcessed,
        processingStatus: project.processingStatus
      },
      timingData,
      message: 'Lyrics synchronized successfully'
    });

  } catch (error) {
    console.error('Lyrics processing error:', error);
    return NextResponse.json(
      { error: 'Failed to process lyrics' },
      { status: 500 }
    );
  }
}
