
'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Mic, 
  MicOff, 
  Play, 
  Pause, 
  Square, 
  Circle, 
  Headphones,
  Volume2,
  VolumeX,
  Settings,
  Waves,
  Download
} from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/hooks/use-toast';
import { Project, RecordingSettings } from '@/lib/types';

interface RecordingInterfaceProps {
  vocalsUrl: string;
  instrumentsUrl: string;
  project?: Project | null;
}

export function RecordingInterface({ vocalsUrl, instrumentsUrl, project }: RecordingInterfaceProps) {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasPermission, setHasPermission] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordings, setRecordings] = useState<any[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordingChunks = useRef<Blob[]>([]);

  const [settings, setSettings] = useState<RecordingSettings>({
    inputGain: 0.8,
    monitorLevel: 0.5,
    pitchGuide: true,
    metronome: false,
    recordingQuality: 'high'
  });

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const requestMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: settings.recordingQuality === 'high' ? 48000 : 44100
        }
      });
      
      streamRef.current = stream;
      setHasPermission(true);
      
      // Set up audio analysis for level monitoring
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      
      source.connect(analyser);
      analyserRef.current = analyser;
      
      // Start level monitoring
      const monitorLevels = () => {
        if (analyserRef.current && hasPermission) {
          const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
          setAudioLevel(average / 255);
          requestAnimationFrame(monitorLevels);
        }
      };
      
      monitorLevels();
      
      toast({
        title: 'Microphone ready',
        description: 'Recording interface is now active',
      });
    } catch (error) {
      console.error('Microphone permission error:', error);
      toast({
        title: 'Microphone access denied',
        description: 'Please allow microphone access to record',
        variant: 'destructive',
      });
    }
  };

  const startRecording = async () => {
    if (!streamRef.current) {
      await requestMicrophonePermission();
      if (!streamRef.current) return;
    }

    try {
      recordingChunks.current = [];
      
      const mediaRecorder = new MediaRecorder(streamRef.current, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordingChunks.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = async () => {
        const blob = new Blob(recordingChunks.current, { type: 'audio/webm' });
        await saveRecording(blob);
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      
      setIsRecording(true);
      setRecordingTime(0);
      
      // Start recording timer
      intervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
      toast({
        title: 'Recording started',
        description: 'Speak or sing into your microphone',
      });
    } catch (error) {
      console.error('Recording start error:', error);
      toast({
        title: 'Recording failed',
        description: 'Unable to start recording',
        variant: 'destructive',
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      toast({
        title: 'Recording stopped',
        description: 'Processing your recording...',
      });
    }
  };

  const saveRecording = async (blob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('recording', blob, 'recording.webm');
      formData.append('projectId', project?.id?.toString() || '');
      formData.append('title', `Recording ${new Date().toLocaleTimeString()}`);
      formData.append('settings', JSON.stringify(settings));

      const response = await fetch('/api/save-recording', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to save recording');
      }

      const data = await response.json();
      setRecordings(prev => [...prev, data.recording]);
      
      toast({
        title: 'Recording saved',
        description: 'Your recording has been processed and saved',
      });
    } catch (error) {
      console.error('Save recording error:', error);
      toast({
        title: 'Save failed',
        description: 'Unable to save recording',
        variant: 'destructive',
      });
    }
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const updateSetting = <K extends keyof RecordingSettings>(
    key: K,
    value: RecordingSettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      {/* Recording Controls */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Mic className="w-5 h-5 text-purple-400" />
            Recording Studio
          </CardTitle>
          <CardDescription className="text-gray-400">
            Record your vocals over the backing tracks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Permission Status */}
          <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
            <div className="flex items-center gap-3">
              {hasPermission ? (
                <>
                  <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-green-400">Microphone Ready</span>
                </>
              ) : (
                <>
                  <div className="w-3 h-3 bg-yellow-400 rounded-full" />
                  <span className="text-yellow-400">Microphone Access Needed</span>
                </>
              )}
            </div>
            
            {!hasPermission && (
              <Button
                onClick={requestMicrophonePermission}
                className="bg-gradient-to-r from-purple-600 to-pink-600"
              >
                Enable Microphone
              </Button>
            )}
          </div>

          {/* Audio Level Meter */}
          {hasPermission && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Input Level</span>
                <span className="text-purple-400">{Math.round(audioLevel * 100)}%</span>
              </div>
              <div className="h-4 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 transition-all duration-150"
                  style={{ width: `${audioLevel * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Recording Timer */}
          {isRecording && (
            <div className="text-center p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
              <div className="flex items-center justify-center gap-2 text-red-400">
                <Circle className="w-4 h-4 fill-current recording-indicator" />
                <span className="text-2xl font-mono">
                  {formatRecordingTime(recordingTime)}
                </span>
              </div>
              <div className="text-sm text-red-300 mt-1">Recording in progress...</div>
            </div>
          )}

          {/* Main Controls */}
          <div className="flex justify-center items-center gap-4">
            <Button
              variant="outline"
              onClick={() => setIsPlaying(!isPlaying)}
              disabled={!vocalsUrl && !instrumentsUrl}
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            
            <Button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={!hasPermission}
              className={`w-16 h-16 rounded-full ${
                isRecording 
                  ? 'bg-red-600 hover:bg-red-700' 
                  : 'bg-gradient-to-r from-purple-600 to-pink-600'
              }`}
            >
              {isRecording ? (
                <Square className="w-6 h-6" />
              ) : (
                <Circle className="w-6 h-6" />
              )}
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setRecordingTime(0)}
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
            >
              <Square className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recording Settings */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-purple-400" />
            Recording Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Input Gain */}
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Input Gain</span>
                <span className="text-purple-400">{Math.round(settings.inputGain * 100)}%</span>
              </div>
              <Slider
                value={[settings.inputGain]}
                onValueChange={([value]) => updateSetting('inputGain', value)}
                max={1}
                min={0}
                step={0.01}
                className="w-full"
              />
            </div>

            {/* Monitor Level */}
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Monitor Level</span>
                <span className="text-purple-400">{Math.round(settings.monitorLevel * 100)}%</span>
              </div>
              <Slider
                value={[settings.monitorLevel]}
                onValueChange={([value]) => updateSetting('monitorLevel', value)}
                max={1}
                min={0}
                step={0.01}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                checked={settings.pitchGuide}
                onCheckedChange={(checked) => updateSetting('pitchGuide', checked)}
              />
              <span className="text-sm text-gray-300">Pitch Guide</span>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={settings.metronome}
                onCheckedChange={(checked) => updateSetting('metronome', checked)}
              />
              <span className="text-sm text-gray-300">Metronome</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recordings List */}
      {recordings.length > 0 && (
        <Card className="bg-slate-800/50 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Waves className="w-5 h-5 text-purple-400" />
              Your Recordings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recordings.map((recording, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center">
                      <Waves className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-white font-medium">{recording.title}</div>
                      <div className="text-sm text-gray-400">
                        {recording.duration ? formatRecordingTime(recording.duration) : 'Processing...'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                      <Play className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
