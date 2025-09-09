
'use client';

import { useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { 
  Play, 
  Pause, 
  Square, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX,
  Headphones
} from 'lucide-react';
import { Waveform } from '@/components/ui/waveform';
import { MixingSettings } from '@/lib/types';
import { formatTime, AudioProcessor } from '@/lib/audio-utils';

interface MixingConsoleProps {
  settings: MixingSettings;
  onChange: (settings: MixingSettings) => void;
  vocalsUrl: string;
  instrumentsUrl: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onPlayPause: () => void;
  onStop: () => void;
  onTimeUpdate: (time: number) => void;
}

export function MixingConsole({
  settings,
  onChange,
  vocalsUrl,
  instrumentsUrl,
  isPlaying,
  currentTime,
  duration,
  onPlayPause,
  onStop,
  onTimeUpdate
}: MixingConsoleProps) {
  const audioProcessorRef = useRef<AudioProcessor | null>(null);

  useEffect(() => {
    if (!audioProcessorRef.current) {
      audioProcessorRef.current = new AudioProcessor();
    }
  }, []);

  const updateSetting = <K extends keyof MixingSettings>(
    key: K,
    value: MixingSettings[K]
  ) => {
    const newSettings = { ...settings, [key]: value };
    onChange(newSettings);
    
    // Update audio processor
    if (audioProcessorRef.current) {
      if (key === 'vocalsVolume') {
        audioProcessorRef.current.setVolume('vocals', settings.vocalsEnabled ? value as number : 0);
      } else if (key === 'instrumentsVolume') {
        audioProcessorRef.current.setVolume('instruments', settings.instrumentsEnabled ? value as number : 0);
      } else if (key === 'masterVolume') {
        audioProcessorRef.current.setMasterVolume(value as number);
      } else if (key === 'vocalsEnabled') {
        audioProcessorRef.current.setVolume('vocals', value ? settings.vocalsVolume : 0);
      } else if (key === 'instrumentsEnabled') {
        audioProcessorRef.current.setVolume('instruments', value ? settings.instrumentsVolume : 0);
      }
    }
  };

  const handleSeek = (newTime: number) => {
    onTimeUpdate(newTime);
  };

  const skip = (seconds: number) => {
    const newTime = Math.max(0, Math.min(duration, currentTime + seconds));
    onTimeUpdate(newTime);
  };

  return (
    <div className="space-y-6">
      {/* Transport Controls */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Headphones className="w-5 h-5 text-purple-400" />
            Transport Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Waveform Display */}
          <div className="space-y-4">
            <div className="flex justify-between text-sm text-gray-400">
              <span>Waveform</span>
              <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
            </div>
            <Waveform
              audioUrl={vocalsUrl || instrumentsUrl}
              currentTime={currentTime}
              isPlaying={isPlaying}
              onTimeUpdate={handleSeek}
              height={100}
              className="bg-slate-700/50 rounded-lg"
            />
          </div>

          {/* Time Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-gray-400">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
            <div className="relative">
              <Progress 
                value={duration > 0 ? (currentTime / duration) * 100 : 0} 
                className="w-full h-2"
              />
              <div 
                className="absolute top-0 w-4 h-4 bg-purple-600 rounded-full transform -translate-y-1 cursor-pointer"
                style={{ 
                  left: `${duration > 0 ? (currentTime / duration) * 100 : 0}%`,
                  transform: 'translateX(-50%) translateY(-50%)'
                }}
                onClick={(e) => {
                  const rect = e.currentTarget.parentElement?.getBoundingClientRect();
                  if (rect) {
                    const x = e.clientX - rect.left;
                    const percentage = x / rect.width;
                    handleSeek(percentage * duration);
                  }
                }}
              />
            </div>
          </div>

          {/* Transport Buttons */}
          <div className="flex justify-center items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => skip(-10)}
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
            >
              <SkipBack className="w-4 h-4" />
            </Button>
            
            <Button
              onClick={onPlayPause}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 w-12 h-12 rounded-full"
              disabled={!vocalsUrl && !instrumentsUrl}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6" />
              )}
            </Button>
            
            <Button
              variant="outline"
              onClick={onStop}
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
            >
              <Square className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => skip(10)}
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Mixing Controls */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Vocals Channel */}
        <Card className="bg-slate-800/50 border-purple-500/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-white flex items-center gap-2">
                Vocals
              </CardTitle>
              <Switch
                checked={settings.vocalsEnabled}
                onCheckedChange={(checked) => updateSetting('vocalsEnabled', checked)}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Volume</span>
                <span className="text-purple-400">{Math.round(settings.vocalsVolume * 100)}%</span>
              </div>
              <Slider
                value={[settings.vocalsVolume]}
                onValueChange={([value]) => updateSetting('vocalsVolume', value)}
                max={1}
                min={0}
                step={0.01}
                className="w-full"
                disabled={!settings.vocalsEnabled}
              />
            </div>

            <div className="flex justify-between items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => updateSetting('vocalsEnabled', !settings.vocalsEnabled)}
                className={settings.vocalsEnabled ? 'text-purple-400' : 'text-gray-500'}
              >
                {settings.vocalsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </Button>
              
              <div className="text-xs text-gray-500">
                {vocalsUrl ? 'Ready' : 'No file'}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Instruments Channel */}
        <Card className="bg-slate-800/50 border-purple-500/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-white flex items-center gap-2">
                Instruments
              </CardTitle>
              <Switch
                checked={settings.instrumentsEnabled}
                onCheckedChange={(checked) => updateSetting('instrumentsEnabled', checked)}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Volume</span>
                <span className="text-purple-400">{Math.round(settings.instrumentsVolume * 100)}%</span>
              </div>
              <Slider
                value={[settings.instrumentsVolume]}
                onValueChange={([value]) => updateSetting('instrumentsVolume', value)}
                max={1}
                min={0}
                step={0.01}
                className="w-full"
                disabled={!settings.instrumentsEnabled}
              />
            </div>

            <div className="flex justify-between items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => updateSetting('instrumentsEnabled', !settings.instrumentsEnabled)}
                className={settings.instrumentsEnabled ? 'text-purple-400' : 'text-gray-500'}
              >
                {settings.instrumentsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </Button>
              
              <div className="text-xs text-gray-500">
                {instrumentsUrl ? 'Ready' : 'No file'}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Master Section */}
        <Card className="bg-slate-800/50 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              Master
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Master Volume</span>
                <span className="text-purple-400">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <Slider
                value={[settings.masterVolume]}
                onValueChange={([value]) => updateSetting('masterVolume', value)}
                max={1}
                min={0}
                step={0.01}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="text-sm text-gray-400">VU Meter</div>
              <div className="h-4 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 transition-all duration-150"
                  style={{ 
                    width: `${settings.masterVolume * 100}%`,
                    transform: `scaleX(${isPlaying ? 1 : 0.1})`,
                    transformOrigin: 'left'
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
