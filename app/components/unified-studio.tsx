
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Play, 
  Pause, 
  Square,
  Mic,
  MicOff, 
  Volume2, 
  VolumeX,
  Radio,
  Music,
  Circle,
  Headphones,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react';
import { TimingData, VisualTheme } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

interface UnifiedStudioProps {
  vocalsUrl?: string;
  instrumentsUrl?: string;
  lyrics: string;
  timingData?: TimingData | null;
  onRecordingSave?: (recordingBlob: Blob) => void;
}

const visualThemes: VisualTheme[] = [
  {
    id: 'default',
    name: 'Purple Dream',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    textColor: '#ffffff',
    highlightColor: '#f59e0b',
    fontFamily: 'Inter',
    fontSize: 24,
    animationType: 'glow'
  },
  {
    id: 'sunset',
    name: 'Sunset Glow',
    background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 50%, #fecfef 100%)',
    textColor: '#1a1a1a',
    highlightColor: '#ef4444',
    fontFamily: 'Inter',
    fontSize: 24,
    animationType: 'slide'
  },
  {
    id: 'neon',
    name: 'Neon City',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
    textColor: '#00ff88',
    highlightColor: '#ff0080',
    fontFamily: 'Inter',
    fontSize: 26,
    animationType: 'glow'
  }
];

export function UnifiedStudio({ vocalsUrl, instrumentsUrl, lyrics, timingData, onRecordingSave }: UnifiedStudioProps) {
  const { toast } = useToast();
  
  // Audio refs
  const vocalsAudioRef = useRef<HTMLAudioElement>(null);
  const instrumentsAudioRef = useRef<HTMLAudioElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunks = useRef<Blob[]>([]);
  
  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  // Mixing controls
  const [vocalsVolume, setVocalsVolume] = useState([0.8]);
  const [instrumentsVolume, setInstrumentsVolume] = useState([0.8]);
  const [masterVolume, setMasterVolume] = useState([0.9]);
  const [micVolume, setMicVolume] = useState([0.7]);
  const [vocalsEnabled, setVocalsEnabled] = useState(true);
  const [instrumentsEnabled, setInstrumentsEnabled] = useState(true);
  
  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPracticeMode, setIsPracticeMode] = useState(true);
  const [micEnabled, setMicEnabled] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  
  // Visual state
  const [selectedTheme, setSelectedTheme] = useState<VisualTheme>(visualThemes[0]);
  const [fontSize, setFontSize] = useState(24);
  const [showLyrics, setShowLyrics] = useState(true);
  
  // Lyrics display
  const displayRef = useRef<HTMLDivElement>(null);
  const lines = lyrics.split('\n').filter(line => line.trim());

  // Initialize audio context and microphone  
  useEffect(() => {
    let animationId: number | null = null;
    let streamRef: MediaStream | null = null;

    const initAudio = async () => {
      try {
        if (micEnabled) {
          // Request microphone access
          streamRef = await navigator.mediaDevices.getUserMedia({ 
            audio: { 
              echoCancellation: true,
              noiseSuppression: true,
              sampleRate: 44100
            } 
          });
          
          // Create audio context
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          
          // Set up real-time analysis
          const analyser = audioContextRef.current.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.8;
          
          const source = audioContextRef.current.createMediaStreamSource(streamRef);
          source.connect(analyser);
          
          // Monitor microphone level in real-time
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          
          const updateMicLevel = () => {
            if (micEnabled && analyser) {
              analyser.getByteTimeDomainData(dataArray);
              
              // Calculate RMS (Root Mean Square) for more accurate level
              let sum = 0;
              for (let i = 0; i < bufferLength; i++) {
                const sample = (dataArray[i] - 128) / 128; // Convert to -1 to 1
                sum += sample * sample;
              }
              const rms = Math.sqrt(sum / bufferLength);
              
              // Update mic level with smoothing
              setMicLevel(prevLevel => prevLevel * 0.7 + rms * 0.3);
              
              if (micEnabled) {
                animationId = requestAnimationFrame(updateMicLevel);
              }
            }
          };
          
          updateMicLevel();
          
          // Setup recording
          mediaRecorderRef.current = new MediaRecorder(streamRef, {
            mimeType: 'audio/webm;codecs=opus'
          });
          
          mediaRecorderRef.current.ondataavailable = (event) => {
            if (event.data.size > 0) {
              recordingChunks.current.push(event.data);
            }
          };
          
          mediaRecorderRef.current.onstop = () => {
            const recordingBlob = new Blob(recordingChunks.current, { type: 'audio/webm' });
            onRecordingSave?.(recordingBlob);
            recordingChunks.current = [];
            
            toast({
              title: 'Recording saved!',
              description: 'Your performance has been recorded successfully',
            });
          };
          
          console.log('✅ Microphone initialized with real-time feedback');
        }
      } catch (error) {
        console.error('Audio initialization error:', error);
        toast({
          title: 'Microphone access denied',
          description: 'Please allow microphone access to use recording features',
          variant: 'destructive'
        });
        setMicEnabled(false);
      }
    };
    
    if (micEnabled) {
      initAudio();
    } else {
      // Clean up when mic is disabled
      if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }
      setMicLevel(0);
    }
    
    return () => {
      // Cleanup
      if (animationId !== null) {
        cancelAnimationFrame(animationId);
      }
      if (streamRef) {
        streamRef.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, [micEnabled, onRecordingSave, toast]);

  // Update audio volumes
  useEffect(() => {
    if (vocalsAudioRef.current) {
      vocalsAudioRef.current.volume = vocalsEnabled ? vocalsVolume[0] * masterVolume[0] : 0;
    }
    if (instrumentsAudioRef.current) {
      instrumentsAudioRef.current.volume = instrumentsEnabled ? instrumentsVolume[0] * masterVolume[0] : 0;
    }
  }, [vocalsVolume, instrumentsVolume, masterVolume, vocalsEnabled, instrumentsEnabled]);

  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      vocalsAudioRef.current?.pause();
      instrumentsAudioRef.current?.pause();
    } else {
      vocalsAudioRef.current?.play();
      instrumentsAudioRef.current?.play();
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying]);

  const handleStop = useCallback(() => {
    if (vocalsAudioRef.current) {
      vocalsAudioRef.current.currentTime = 0;
    }
    if (instrumentsAudioRef.current) {
      instrumentsAudioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const handleRecord = useCallback(() => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'inactive') {
        mediaRecorderRef.current.start();
        setIsRecording(true);
        
        // Auto-start playback for recording
        if (!isPlaying) {
          handlePlayPause();
        }
      }
    }
  }, [isRecording, isPlaying, handlePlayPause]);

  // Find current lyrics info
  const getCurrentLyricInfo = useCallback(() => {
    if (!timingData) return { currentLineIndex: 0, currentWordIndex: -1 };

    let currentLineIndex = 0;
    let currentWordIndex = -1;

    for (let i = 0; i < timingData.lines.length; i++) {
      const line = timingData.lines[i];
      if (currentTime >= line.startTime && currentTime <= line.endTime) {
        currentLineIndex = i;
        
        if (line.words) {
          for (let j = 0; j < line.words.length; j++) {
            const word = line.words[j];
            if (currentTime >= word.startTime && currentTime <= word.endTime) {
              currentWordIndex = j;
              break;
            }
          }
        }
        break;
      } else if (currentTime < line.startTime) {
        currentLineIndex = Math.max(0, i - 1);
        break;
      }
    }

    return { currentLineIndex, currentWordIndex };
  }, [timingData, currentTime]);

  const { currentLineIndex, currentWordIndex } = getCurrentLyricInfo();

  // Auto-scroll lyrics
  useEffect(() => {
    if (displayRef.current && isPlaying && showLyrics) {
      const currentLineElement = displayRef.current.querySelector(`[data-line-index="${currentLineIndex}"]`);
      if (currentLineElement) {
        currentLineElement.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center' 
        });
      }
    }
  }, [currentLineIndex, isPlaying, showLyrics]);

  const renderLyricLine = (line: string, lineIndex: number) => {
    const isCurrentLine = lineIndex === currentLineIndex;
    const lineData = timingData?.lines?.[lineIndex];
    
    // Structure tags like [Verse 1], [Chorus], etc.
    const isStructureTag = line.trim().match(/^\[.*\]$/);
    
    if (isStructureTag) {
      return (
        <div 
          key={lineIndex}
          data-line-index={lineIndex}
          className="text-center py-4"
        >
          <Badge 
            variant="outline" 
            className="border-purple-500/50 text-purple-400 text-lg px-4 py-2"
          >
            {line.trim().replace(/^\[|\]$/g, '')}
          </Badge>
        </div>
      );
    }

    if (!lineData?.words) {
      return (
        <div 
          key={lineIndex}
          data-line-index={lineIndex}
          className={`text-center py-2 transition-all duration-300 ${
            isCurrentLine 
              ? 'text-2xl font-bold scale-110' 
              : 'text-xl opacity-60'
          }`}
          style={{ 
            color: isCurrentLine ? selectedTheme.highlightColor : selectedTheme.textColor,
            fontSize: `${fontSize}px`
          }}
        >
          {line}
        </div>
      );
    }

    return (
      <div 
        key={lineIndex}
        data-line-index={lineIndex}
        className={`text-center py-3 transition-all duration-300 ${
          isCurrentLine ? 'scale-110' : 'opacity-70'
        }`}
        style={{ fontSize: `${fontSize}px` }}
      >
        {lineData.words.map((word, wordIndex) => {
          const isCurrentWord = isCurrentLine && wordIndex === currentWordIndex;
          const hasPlayed = isCurrentLine && wordIndex < currentWordIndex;
          
          return (
            <span
              key={wordIndex}
              className={`inline-block mx-1 transition-all duration-200 ${
                selectedTheme.animationType === 'glow' ? 'drop-shadow-lg' : ''
              }`}
              style={{
                color: isCurrentWord 
                  ? selectedTheme.highlightColor 
                  : hasPlayed 
                    ? selectedTheme.highlightColor + '80'
                    : selectedTheme.textColor,
                fontWeight: isCurrentWord ? 'bold' : 'normal',
                transform: isCurrentWord ? 'scale(1.1)' : 'scale(1)',
                textShadow: isCurrentWord && selectedTheme.animationType === 'glow' 
                  ? `0 0 20px ${selectedTheme.highlightColor}` 
                  : 'none'
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Main Control Panel */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Playback Controls */}
        <Card className="bg-slate-800/50 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Play className="w-5 h-5 text-purple-400" />
              Playback Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Button
                variant={isPlaying ? "secondary" : "default"}
                size="lg"
                onClick={handlePlayPause}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                disabled={!vocalsUrl && !instrumentsUrl}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </Button>
              <Button variant="outline" size="lg" onClick={handleStop}>
                <Square className="w-5 h-5" />
              </Button>
            </div>
            
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-gray-400">
                <span>{Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, '0')}</span>
                <span>{Math.floor(duration / 60)}:{Math.floor(duration % 60).toString().padStart(2, '0')}</span>
              </div>
              <Progress value={duration > 0 ? (currentTime / duration) * 100 : 0} className="w-full" />
            </div>
          </CardContent>
        </Card>

        {/* Recording Controls */}
        <Card className="bg-slate-800/50 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Mic className="w-5 h-5 text-red-400" />
              Recording Studio
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMicEnabled(!micEnabled)}
                className={micEnabled ? 'border-green-500 text-green-400' : 'border-gray-600 text-gray-400'}
              >
                {micEnabled ? <Mic className="w-4 h-4 mr-2" /> : <MicOff className="w-4 h-4 mr-2" />}
                {micEnabled ? 'Mic On' : 'Mic Off'}
              </Button>
              
              <Button
                onClick={handleRecord}
                disabled={!micEnabled}
                className={isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-gradient-to-r from-red-600 to-pink-600'}
              >
                {isRecording ? <Square className="w-4 h-4 mr-2" /> : <Circle className="w-4 h-4 mr-2" />}
                {isRecording ? 'Stop Recording' : 'Start Recording'}
              </Button>
            </div>

            {/* Practice Mode Toggle */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Practice Mode</span>
              <Switch
                checked={isPracticeMode}
                onCheckedChange={setIsPracticeMode}
              />
            </div>

            {/* Mic Level Meter */}
            {micEnabled && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Mic Level</span>
                  <span>{Math.round(micLevel * 100)}%</span>
                </div>
                <Progress value={micLevel * 100} className="w-full" />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Visual Controls */}
        <Card className="bg-slate-800/50 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Eye className="w-5 h-5 text-purple-400" />
              Visual Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Show Lyrics</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowLyrics(!showLyrics)}
                className={showLyrics ? 'border-purple-500 text-purple-400' : 'border-gray-600'}
              >
                {showLyrics ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </Button>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-400">Theme</label>
              <Select 
                value={selectedTheme.id} 
                onValueChange={(value) => {
                  const theme = visualThemes.find(t => t.id === value) || visualThemes[0];
                  setSelectedTheme(theme);
                }}
              >
                <SelectTrigger className="bg-slate-700 border-gray-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {visualThemes.map((theme) => (
                    <SelectItem key={theme.id} value={theme.id}>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-4 h-4 rounded-full" 
                          style={{ background: theme.background }}
                        />
                        {theme.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Audio Mixing Panel */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-purple-400" />
            Audio Mixing Console
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-6">
            {/* Vocals */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Vocals</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setVocalsEnabled(!vocalsEnabled)}
                  className={vocalsEnabled ? 'text-purple-400' : 'text-gray-500'}
                >
                  {vocalsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </Button>
              </div>
              <Slider
                value={vocalsVolume}
                onValueChange={setVocalsVolume}
                max={1}
                step={0.01}
                className="w-full"
                disabled={!vocalsEnabled}
              />
              <div className="text-xs text-center text-gray-400">
                {Math.round(vocalsVolume[0] * 100)}%
              </div>
            </div>

            {/* Instruments */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Instruments</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setInstrumentsEnabled(!instrumentsEnabled)}
                  className={instrumentsEnabled ? 'text-purple-400' : 'text-gray-500'}
                >
                  {instrumentsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </Button>
              </div>
              <Slider
                value={instrumentsVolume}
                onValueChange={setInstrumentsVolume}
                max={1}
                step={0.01}
                className="w-full"
                disabled={!instrumentsEnabled}
              />
              <div className="text-xs text-center text-gray-400">
                {Math.round(instrumentsVolume[0] * 100)}%
              </div>
            </div>

            {/* Microphone */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Microphone</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className={micEnabled ? 'text-green-400' : 'text-gray-500'}
                >
                  {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </Button>
              </div>
              <Slider
                value={micVolume}
                onValueChange={setMicVolume}
                max={1}
                step={0.01}
                className="w-full"
                disabled={!micEnabled}
              />
              <div className="text-xs text-center text-gray-400">
                {Math.round(micVolume[0] * 100)}%
              </div>
            </div>

            {/* Master */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Master</span>
                <Headphones className="w-4 h-4 text-purple-400" />
              </div>
              <Slider
                value={masterVolume}
                onValueChange={setMasterVolume}
                max={1}
                step={0.01}
                className="w-full"
              />
              <div className="text-xs text-center text-gray-400">
                {Math.round(masterVolume[0] * 100)}%
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Synchronized Lyrics Display */}
      {showLyrics && (
        <Card className="bg-slate-800/50 border-purple-500/20 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Music className="w-5 h-5 text-purple-400" />
              Synchronized Lyrics
              {timingData && (
                <Badge className="bg-green-500/20 text-green-400 border-green-500/50 ml-2">
                  AI Synchronized
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div
              ref={displayRef}
              className="relative min-h-[300px] max-h-[500px] overflow-y-auto custom-scrollbar"
              style={{ 
                background: selectedTheme.background,
                fontFamily: selectedTheme.fontFamily
              }}
            >
              {/* Animated Background Elements */}
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-10 left-10 w-20 h-20 bg-white rounded-full animate-pulse" />
                <div className="absolute bottom-10 right-10 w-16 h-16 bg-white rounded-full animate-pulse delay-300" />
              </div>

              {/* Lyrics Display */}
              <div className="relative z-10 p-8 space-y-4">
                {lyrics ? (
                  lines.map((line, index) => renderLyricLine(line, index))
                ) : (
                  <div className="text-center py-20">
                    <Music className="w-12 h-12 mx-auto mb-4 text-white/50" />
                    <p className="text-xl text-white/70">
                      Add lyrics to see synchronized display
                    </p>
                  </div>
                )}
              </div>

              {/* Progress Indicator */}
              {timingData && (
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-black/30 backdrop-blur-sm rounded-full p-2">
                    <div 
                      className="h-2 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full transition-all duration-300"
                      style={{ 
                        width: `${timingData.duration > 0 ? (currentTime / timingData.duration) * 100 : 0}%` 
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Hidden Audio Elements */}
      <audio
        ref={vocalsAudioRef}
        src={vocalsUrl}
        onLoadedMetadata={() => {
          if (vocalsAudioRef.current) {
            setDuration(vocalsAudioRef.current.duration);
          }
        }}
        onTimeUpdate={() => {
          if (vocalsAudioRef.current) {
            setCurrentTime(vocalsAudioRef.current.currentTime);
          }
        }}
        onEnded={() => setIsPlaying(false)}
      />
      
      <audio
        ref={instrumentsAudioRef}
        src={instrumentsUrl}
        onLoadedMetadata={() => {
          if (!duration && instrumentsAudioRef.current) {
            setDuration(instrumentsAudioRef.current.duration);
          }
        }}
        onEnded={() => setIsPlaying(false)}
      />
    </div>
  );
}
