
'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { 
  Upload, 
  Play, 
  Pause, 
  Square, 
  Mic, 
  Volume2, 
  VolumeX, 
  SkipBack, 
  SkipForward,
  Settings,
  Sparkles,
  Download,
  Music
} from 'lucide-react';
import { AudioUploader } from '@/components/audio-uploader';
import { MixingConsole } from '@/components/mixing-console';
import { LyricsEditor } from '@/components/lyrics-editor';
import { KaraokeDisplay } from '@/components/karaoke-display';
import { RecordingInterface } from '@/components/recording-interface';
import { UnifiedStudio } from '@/components/unified-studio';
import { ExportPanel } from '@/components/export-panel';
import { ExportDialog } from '@/components/export-dialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/hooks/use-toast';
import { AudioProcessor } from '@/lib/audio-utils';
import { MixingSettings, Project } from '@/lib/types';

export function StudioInterface() {
  const { toast } = useToast();
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('upload');
  const [audioProcessor] = useState(() => new AudioProcessor());
  
  // Audio state
  const [vocalsFile, setVocalsFile] = useState<File | null>(null);
  const [instrumentsFile, setInstrumentsFile] = useState<File | null>(null);
  const [vocalsUrl, setVocalsUrl] = useState<string>('');
  const [instrumentsUrl, setInstrumentsUrl] = useState<string>('');
  
  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Mixing state
  const [mixingSettings, setMixingSettings] = useState<MixingSettings>({
    vocalsVolume: 0.8,
    instrumentsVolume: 0.8,
    masterVolume: 0.9,
    vocalsEnabled: true,
    instrumentsEnabled: true
  });

  // Lyrics state
  const [lyrics, setLyrics] = useState('');
  const [timingData, setTimingData] = useState(null);

  // Project state
  const [projectTitle, setProjectTitle] = useState('New Project');
  const [projectDescription, setProjectDescription] = useState('');

  const vocalsAudioRef = useRef<HTMLAudioElement>(null);
  const instrumentsAudioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const initAudio = async () => {
      await audioProcessor.initializeAudioContext();
    };
    initAudio();
  }, [audioProcessor]);

  const handleAudioUpload = async (file: File, type: 'vocals' | 'instruments') => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('type', type);

      const response = await fetch('/api/upload-audio', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload audio');
      }

      const data = await response.json();
      
      if (type === 'vocals') {
        setVocalsFile(file);
        setVocalsUrl(data.url);
      } else {
        setInstrumentsFile(file);
        setInstrumentsUrl(data.url);
      }

      toast({
        title: 'Upload successful',
        description: `${type} track uploaded and ready to use`,
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload failed',
        description: 'Please try again',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleProcessLyrics = async () => {
    if (!lyrics.trim() || (!vocalsUrl && !instrumentsUrl)) {
      toast({
        title: 'Missing requirements',
        description: 'Please add lyrics and upload at least one audio track',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessing(true);
    
    try {
      console.log('Processing lyrics with time-based alignment...');
      
      // Send to server for lyrics alignment (time-based for now)
      const response = await fetch('/api/process-lyrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lyrics,
          vocalsUrl,
          instrumentsUrl,
          projectTitle,
          projectDescription
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to process lyrics');
      }

      const data = await response.json();
      setTimingData(data.timingData);
      setCurrentProject(data.project);
      
      toast({
        title: 'Lyrics synchronized!',
        description: 'Successfully aligned lyrics with audio timing',
      });

      setActiveTab('karaoke');
    } catch (error) {
      console.error('Processing error:', error);
      toast({
        title: 'Processing failed',
        description: 'Unable to synchronize lyrics. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      vocalsAudioRef.current?.pause();
      instrumentsAudioRef.current?.pause();
    } else {
      vocalsAudioRef.current?.play();
      instrumentsAudioRef.current?.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleStop = () => {
    if (vocalsAudioRef.current) {
      vocalsAudioRef.current.currentTime = 0;
    }
    if (instrumentsAudioRef.current) {
      instrumentsAudioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleTimeUpdate = (time: number) => {
    if (vocalsAudioRef.current) {
      vocalsAudioRef.current.currentTime = time;
    }
    if (instrumentsAudioRef.current) {
      instrumentsAudioRef.current.currentTime = time;
    }
    setCurrentTime(time);
  };

  const handleRecordingSave = async (recordingBlob: Blob) => {
    if (!currentProject) {
      toast({
        title: 'No project found',
        description: 'Please create a project first before recording',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsLoading(true);
      
      // Create FormData for the recording
      const formData = new FormData();
      formData.append('audio', recordingBlob, 'recording.webm');
      formData.append('projectId', currentProject.id.toString());
      formData.append('title', `${currentProject.title} - Recording ${new Date().toLocaleString()}`);

      const response = await fetch('/api/save-recording', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to save recording');
      }

      const data = await response.json();
      
      toast({
        title: 'Recording saved!',
        description: 'Your performance has been saved successfully',
      });

    } catch (error) {
      console.error('Recording save error:', error);
      toast({
        title: 'Save failed',
        description: 'Unable to save recording. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Project Header */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl text-white flex items-center gap-2">
                <Music className="w-6 h-6 text-purple-400" />
                {projectTitle}
              </CardTitle>
              <CardDescription className="text-gray-400">
                {projectDescription || 'Professional recording studio session'}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  toast({
                    title: 'Settings',
                    description: 'Project settings panel coming soon!',
                  });
                }}
              >
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Button>
              <ExportDialog
                projectTitle={projectTitle}
                vocalsUrl={vocalsUrl}
                instrumentsUrl={instrumentsUrl}
              >
                <Button className="bg-gradient-to-r from-purple-600 to-pink-600">
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </ExportDialog>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main Studio Interface */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-5 w-full bg-slate-800/50 border-purple-500/20">
          <TabsTrigger value="upload" className="data-[state=active]:bg-purple-600">
            <Upload className="w-4 h-4 mr-2" />
            Upload
          </TabsTrigger>
          <TabsTrigger value="lyrics" className="data-[state=active]:bg-purple-600">
            <Sparkles className="w-4 h-4 mr-2" />
            Lyrics
          </TabsTrigger>
          <TabsTrigger value="mixing" className="data-[state=active]:bg-purple-600">
            <Volume2 className="w-4 h-4 mr-2" />
            Mixing
          </TabsTrigger>
          <TabsTrigger value="karaoke" className="data-[state=active]:bg-purple-600">
            <Music className="w-4 h-4 mr-2" />
            Karaoke
          </TabsTrigger>
          <TabsTrigger value="recording" className="data-[state=active]:bg-purple-600">
            <Mic className="w-4 h-4 mr-2" />
            Record
          </TabsTrigger>
        </TabsList>

        {/* Upload Tab */}
        <TabsContent value="upload" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <AudioUploader
              title="Vocals Track"
              description="Upload your isolated vocals audio file"
              onFileSelect={(file) => handleAudioUpload(file, 'vocals')}
              file={vocalsFile}
              isLoading={isLoading}
            />
            <AudioUploader
              title="Instruments Track"
              description="Upload your backing/instrumental track"
              onFileSelect={(file) => handleAudioUpload(file, 'instruments')}
              file={instrumentsFile}
              isLoading={isLoading}
            />
          </div>

          {/* Project Info */}
          <Card className="bg-slate-800/50 border-purple-500/20">
            <CardHeader>
              <CardTitle className="text-white">Project Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title" className="text-gray-300">Project Title</Label>
                <Input
                  id="title"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="bg-slate-700 border-gray-600 text-white"
                />
              </div>
              <div>
                <Label htmlFor="description" className="text-gray-300">Description (Optional)</Label>
                <Input
                  id="description"
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  className="bg-slate-700 border-gray-600 text-white"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Lyrics Tab */}
        <TabsContent value="lyrics" className="space-y-6">
          <LyricsEditor
            lyrics={lyrics}
            onChange={setLyrics}
            onProcess={handleProcessLyrics}
            isProcessing={isProcessing}
            hasAudio={!!(vocalsUrl || instrumentsUrl)}
          />
        </TabsContent>

        {/* Mixing Tab */}
        <TabsContent value="mixing" className="space-y-6">
          <MixingConsole
            settings={mixingSettings}
            onChange={setMixingSettings}
            vocalsUrl={vocalsUrl}
            instrumentsUrl={instrumentsUrl}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            onPlayPause={handlePlayPause}
            onStop={handleStop}
            onTimeUpdate={handleTimeUpdate}
          />
        </TabsContent>

        {/* Karaoke Tab */}
        <TabsContent value="karaoke" className="space-y-6">
          <KaraokeDisplay
            lyrics={lyrics}
            timingData={timingData}
            currentTime={currentTime}
            isPlaying={isPlaying}
          />
        </TabsContent>

        {/* Recording Tab - NEW UNIFIED INTERFACE */}
        <TabsContent value="recording" className="space-y-6">
          <UnifiedStudio
            vocalsUrl={vocalsUrl}
            instrumentsUrl={instrumentsUrl}
            lyrics={lyrics}
            timingData={timingData}
            onRecordingSave={handleRecordingSave}
          />
        </TabsContent>
      </Tabs>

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
