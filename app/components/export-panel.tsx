
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Download, 
  FileAudio, 
  Video, 
  Settings, 
  Sparkles,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/hooks/use-toast';
import { ExportSettings, Project } from '@/lib/types';

interface ExportPanelProps {
  project?: Project | null;
  onExport?: (settings: ExportSettings) => Promise<void>;
}

export function ExportPanel({ project, onExport }: ExportPanelProps) {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [settings, setSettings] = useState<ExportSettings>({
    format: 'mp3',
    quality: 'high',
    aspectRatio: '16:9',
    includeVisuals: false
  });

  const handleExport = async () => {
    if (!project) {
      toast({
        title: 'No project selected',
        description: 'Please select a project to export',
        variant: 'destructive',
      });
      return;
    }

    setIsExporting(true);
    setExportProgress(0);

    try {
      // Simulate export progress
      const progressInterval = setInterval(() => {
        setExportProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 500);

      // Call the export function
      if (onExport) {
        await onExport(settings);
      } else {
        // Default export simulation
        await new Promise(resolve => setTimeout(resolve, 5000));
      }

      clearInterval(progressInterval);
      setExportProgress(100);

      toast({
        title: 'Export completed',
        description: `Your ${settings.format.toUpperCase()} file is ready for download`,
      });

      // Reset after a delay
      setTimeout(() => {
        setIsExporting(false);
        setExportProgress(0);
      }, 2000);

    } catch (error) {
      console.error('Export error:', error);
      setIsExporting(false);
      setExportProgress(0);
      toast({
        title: 'Export failed',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const updateSetting = <K extends keyof ExportSettings>(
    key: K,
    value: ExportSettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const formatSizes = {
    mp3: { low: '~3MB', medium: '~5MB', high: '~8MB' },
    wav: { low: '~15MB', medium: '~25MB', high: '~40MB' },
    mp4: { low: '~10MB', medium: '~20MB', high: '~35MB' }
  };

  const estimatedSize = formatSizes[settings.format]?.[settings.quality] || '~5MB';

  return (
    <Card className="bg-slate-800/50 border-purple-500/20">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Download className="w-5 h-5 text-purple-400" />
          Export Settings
        </CardTitle>
        <CardDescription className="text-gray-400">
          Export your project in various formats for sharing
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Project Status */}
        <div className="flex items-center gap-4 p-4 bg-slate-700/30 rounded-lg">
          {project ? (
            <>
              <CheckCircle className="w-5 h-5 text-green-400" />
              <div>
                <div className="text-white font-medium">{project.title}</div>
                <div className="text-sm text-gray-400">Ready for export</div>
              </div>
            </>
          ) : (
            <>
              <AlertCircle className="w-5 h-5 text-yellow-400" />
              <div>
                <div className="text-yellow-400 font-medium">No project loaded</div>
                <div className="text-sm text-gray-400">Load a project to enable export</div>
              </div>
            </>
          )}
        </div>

        {/* Export Format */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Export Format</label>
            <div className="grid grid-cols-3 gap-2">
              {['mp3', 'wav', 'mp4'].map((format) => (
                <Button
                  key={format}
                  variant={settings.format === format ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSetting('format', format as any)}
                  className={settings.format === format ? 'bg-purple-600' : 'border-purple-500/50 text-purple-400'}
                >
                  {format === 'mp3' && <FileAudio className="w-4 h-4 mr-1" />}
                  {format === 'wav' && <FileAudio className="w-4 h-4 mr-1" />}
                  {format === 'mp4' && <Video className="w-4 h-4 mr-1" />}
                  {format.toUpperCase()}
                </Button>
              ))}
            </div>
          </div>

          {/* Quality Settings */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Quality</label>
            <Select value={settings.quality} onValueChange={(value: any) => updateSetting('quality', value)}>
              <SelectTrigger className="bg-slate-700 border-gray-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low (Faster)</SelectItem>
                <SelectItem value="medium">Medium (Balanced)</SelectItem>
                <SelectItem value="high">High (Best Quality)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Video Settings (if MP4) */}
          {settings.format === 'mp4' && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300">Aspect Ratio</label>
                <Select value={settings.aspectRatio} onValueChange={(value: any) => updateSetting('aspectRatio', value)}>
                  <SelectTrigger className="bg-slate-700 border-gray-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="16:9">16:9 (Landscape)</SelectItem>
                    <SelectItem value="9:16">9:16 (Portrait)</SelectItem>
                    <SelectItem value="1:1">1:1 (Square)</SelectItem>
                    <SelectItem value="4:3">4:3 (Traditional)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-300">Include Lyrics Animation</label>
                  <p className="text-xs text-gray-500">Add karaoke-style lyrics to video</p>
                </div>
                <Switch
                  checked={settings.includeVisuals}
                  onCheckedChange={(checked) => updateSetting('includeVisuals', checked)}
                />
              </div>
            </>
          )}

          {/* File Info */}
          <div className="p-3 bg-slate-700/30 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Estimated Size:</span>
              <span className="text-purple-400">{estimatedSize}</span>
            </div>
            {settings.format === 'mp4' && settings.includeVisuals && (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Sparkles className="w-3 h-3" />
                <span>With AI-synchronized lyrics animation</span>
              </div>
            )}
          </div>
        </div>

        {/* Export Progress */}
        {isExporting && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-purple-400">Exporting...</span>
              <span className="text-purple-400">{exportProgress}%</span>
            </div>
            <Progress value={exportProgress} className="w-full" />
            <div className="text-xs text-gray-500 text-center">
              {exportProgress < 50 ? 'Processing audio tracks...' :
               exportProgress < 80 ? 'Generating output file...' :
               exportProgress < 100 ? 'Finalizing export...' :
               'Export complete!'}
            </div>
          </div>
        )}

        {/* Export Button */}
        <Button
          onClick={handleExport}
          disabled={!project || isExporting}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
        >
          {isExporting ? (
            <>
              <LoadingSpinner size="sm" className="mr-2" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              Export {settings.format.toUpperCase()}
            </>
          )}
        </Button>

        <div className="text-xs text-gray-500 space-y-1">
          <p>• Export includes mixed audio with your recording settings</p>
          <p>• MP4 exports include synchronized lyrics animation</p>
          <p>• High quality recommended for final recordings</p>
        </div>
      </CardContent>
    </Card>
  );
}
