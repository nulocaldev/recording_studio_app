
'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Download, Music, FileAudio, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { exportMix, downloadBlob, generateExportFilename, ExportOptions } from '@/lib/export-utils';

interface ExportDialogProps {
  projectTitle: string;
  vocalsUrl?: string;
  instrumentsUrl?: string;
  children?: React.ReactNode;
}

export function ExportDialog({ projectTitle, vocalsUrl, instrumentsUrl, children }: ExportDialogProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'wav',
    quality: 'high',
    includeLyrics: false,
    includeVocals: !!vocalsUrl,
    includeInstruments: !!instrumentsUrl
  });

  const handleExport = async () => {
    if (!vocalsUrl && !instrumentsUrl) {
      toast({
        title: 'No audio tracks',
        description: 'Please upload audio tracks before exporting',
        variant: 'destructive'
      });
      return;
    }

    setIsExporting(true);
    setExportProgress(0);

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setExportProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      // Export the mix
      const exportBlob = await exportMix(
        exportOptions.includeVocals ? vocalsUrl : undefined,
        exportOptions.includeInstruments ? instrumentsUrl : undefined,
        exportOptions
      );

      clearInterval(progressInterval);
      setExportProgress(100);

      // Generate filename and download
      const filename = generateExportFilename(projectTitle, exportOptions);
      downloadBlob(exportBlob, filename);

      toast({
        title: 'Export complete!',
        description: `${filename} has been downloaded successfully`,
      });

      setIsOpen(false);
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: 'Export failed',
        description: 'Unable to export audio. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const hasAnyTracks = !!vocalsUrl || !!instrumentsUrl;
  const hasSelectedTracks = exportOptions.includeVocals || exportOptions.includeInstruments;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button className="bg-gradient-to-r from-purple-600 to-pink-600">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] bg-slate-900 border-purple-500/20">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <FileAudio className="w-5 h-5 text-purple-400" />
            Export Audio
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Configure export settings for your mixed audio
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Track Selection */}
          <Card className="bg-slate-800/50 border-purple-500/20">
            <CardContent className="p-4 space-y-4">
              <h3 className="text-white font-medium mb-3">Select Tracks</h3>
              
              <div className="space-y-3">
                {vocalsUrl && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Music className="w-4 h-4 text-purple-400" />
                      <span className="text-gray-300">Vocals</span>
                    </div>
                    <Switch
                      checked={exportOptions.includeVocals}
                      onCheckedChange={(checked) => 
                        setExportOptions(prev => ({ ...prev, includeVocals: checked }))
                      }
                    />
                  </div>
                )}
                
                {instrumentsUrl && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Music className="w-4 h-4 text-blue-400" />
                      <span className="text-gray-300">Instruments</span>
                    </div>
                    <Switch
                      checked={exportOptions.includeInstruments}
                      onCheckedChange={(checked) => 
                        setExportOptions(prev => ({ ...prev, includeInstruments: checked }))
                      }
                    />
                  </div>
                )}
              </div>
              
              {!hasSelectedTracks && hasAnyTracks && (
                <p className="text-red-400 text-sm">Please select at least one track to export</p>
              )}
            </CardContent>
          </Card>

          {/* Format Settings */}
          <Card className="bg-slate-800/50 border-purple-500/20">
            <CardContent className="p-4 space-y-4">
              <h3 className="text-white font-medium mb-3">Format Settings</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Format</label>
                  <Select 
                    value={exportOptions.format} 
                    onValueChange={(value: 'mp3' | 'wav' | 'ogg') => 
                      setExportOptions(prev => ({ ...prev, format: value }))
                    }
                  >
                    <SelectTrigger className="bg-slate-700 border-gray-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="wav">WAV (Uncompressed)</SelectItem>
                      <SelectItem value="mp3">MP3 (Compressed)</SelectItem>
                      <SelectItem value="ogg">OGG (Open Source)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Quality</label>
                  <Select 
                    value={exportOptions.quality} 
                    onValueChange={(value: 'low' | 'medium' | 'high') => 
                      setExportOptions(prev => ({ ...prev, quality: value }))
                    }
                  >
                    <SelectTrigger className="bg-slate-700 border-gray-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High (Best Quality)</SelectItem>
                      <SelectItem value="medium">Medium (Balanced)</SelectItem>
                      <SelectItem value="low">Low (Small File)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Export Progress */}
          {isExporting && (
            <Card className="bg-slate-800/50 border-purple-500/20">
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-purple-400">Exporting audio...</span>
                    <span className="text-sm text-purple-400">{exportProgress}%</span>
                  </div>
                  <Progress value={exportProgress} className="w-full" />
                  <div className="text-xs text-gray-500">
                    Processing audio tracks and creating mixed output
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3">
            <Button 
              variant="outline" 
              onClick={() => setIsOpen(false)}
              disabled={isExporting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleExport}
              disabled={!hasAnyTracks || !hasSelectedTracks || isExporting}
              className="bg-gradient-to-r from-purple-600 to-pink-600"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export Audio
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
