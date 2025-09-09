
'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Music, 
  Palette, 
  Type, 
  Monitor, 
  Sparkles,
  Settings2,
  Eye
} from 'lucide-react';
import { VisualTheme, TimingData } from '@/lib/types';

interface KaraokeDisplayProps {
  lyrics: string;
  timingData?: TimingData | null;
  currentTime: number;
  isPlaying: boolean;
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
    id: 'ocean',
    name: 'Ocean Waves',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    textColor: '#ffffff',
    highlightColor: '#06b6d4',
    fontFamily: 'Inter',
    fontSize: 24,
    animationType: 'bounce'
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

export function KaraokeDisplay({ lyrics, timingData, currentTime, isPlaying }: KaraokeDisplayProps) {
  const [selectedTheme, setSelectedTheme] = useState<VisualTheme>(visualThemes[0]);
  const [fontSize, setFontSize] = useState(24);
  const [showPreview, setShowPreview] = useState(true);
  const displayRef = useRef<HTMLDivElement>(null);

  const lines = lyrics.split('\n').filter(line => line.trim());

  // Find current line and word based on timing data
  const getCurrentLyricInfo = () => {
    if (!timingData) return { currentLineIndex: 0, currentWordIndex: -1 };

    let currentLineIndex = 0;
    let currentWordIndex = -1;

    for (let i = 0; i < timingData.lines.length; i++) {
      const line = timingData.lines[i];
      if (currentTime >= line.startTime && currentTime <= line.endTime) {
        currentLineIndex = i;
        
        // Find current word within the line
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
  };

  const { currentLineIndex, currentWordIndex } = getCurrentLyricInfo();

  // Auto-scroll to current line
  useEffect(() => {
    if (displayRef.current && isPlaying) {
      const currentLineElement = displayRef.current.querySelector(`[data-line-index="${currentLineIndex}"]`);
      if (currentLineElement) {
        currentLineElement.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center' 
        });
      }
    }
  }, [currentLineIndex, isPlaying]);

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
      // Fallback for lines without word timing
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

    // Render with word-level timing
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
                selectedTheme.animationType === 'bounce' ? 'hover:animate-bounce' :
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
                  : 'none',
                animation: isCurrentWord && selectedTheme.animationType === 'slide'
                  ? 'slideIn 0.3s ease-out'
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
      {/* Theme Controls */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-purple-400" />
            Visual Themes
          </CardTitle>
          <CardDescription className="text-gray-400">
            Customize the karaoke display appearance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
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

            <div className="space-y-2">
              <label className="text-sm text-gray-400">Font Size</label>
              <div className="space-y-2">
                <Slider
                  value={[fontSize]}
                  onValueChange={([value]) => setFontSize(value)}
                  min={16}
                  max={48}
                  step={2}
                  className="w-full"
                />
                <div className="text-xs text-purple-400 text-center">
                  {fontSize}px
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-400">Preview Mode</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
              className={showPreview ? 'border-purple-500 text-purple-400' : 'border-gray-600 text-gray-400'}
            >
              <Eye className="w-4 h-4 mr-2" />
              {showPreview ? 'Hide' : 'Show'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Karaoke Display */}
      {showPreview && (
        <Card className="bg-slate-800/50 border-purple-500/20 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Music className="w-5 h-5 text-purple-400" />
              Karaoke Display
              {timingData && (
                <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                  AI Synchronized
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div
              ref={displayRef}
              className="relative min-h-[400px] overflow-y-auto custom-scrollbar"
              style={{ 
                background: selectedTheme.background,
                fontFamily: selectedTheme.fontFamily
              }}
            >
              {/* Animated Background Elements */}
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-10 left-10 w-20 h-20 bg-white rounded-full animate-pulse" />
                <div className="absolute bottom-10 right-10 w-16 h-16 bg-white rounded-full animate-pulse delay-300" />
                <div className="absolute top-1/2 left-1/4 w-12 h-12 bg-white rounded-full animate-pulse delay-700" />
              </div>

              {/* Lyrics Display */}
              <div className="relative z-10 p-8 space-y-4">
                {lyrics ? (
                  lines.map((line, index) => renderLyricLine(line, index))
                ) : (
                  <div className="text-center py-20">
                    <Sparkles className="w-12 h-12 mx-auto mb-4 text-white/50" />
                    <p className="text-xl text-white/70">
                      Add lyrics to see the karaoke display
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

      {/* Timing Status */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-400">Status:</span>
              </div>
              {timingData ? (
                <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                  <Sparkles className="w-3 h-3 mr-1" />
                  AI Synchronized
                </Badge>
              ) : lyrics ? (
                <Badge variant="outline" className="border-yellow-500/50 text-yellow-400">
                  Needs Processing
                </Badge>
              ) : (
                <Badge variant="outline" className="border-gray-500/50 text-gray-400">
                  No Lyrics
                </Badge>
              )}
            </div>

            {timingData && (
              <div className="text-sm text-gray-400">
                Line {currentLineIndex + 1} of {timingData.lines?.length || lines.length}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
