
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Sparkles, 
  FileText, 
  Clock, 
  Zap, 
  Upload,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface LyricsEditorProps {
  lyrics: string;
  onChange: (lyrics: string) => void;
  onProcess: () => void;
  isProcessing: boolean;
  hasAudio: boolean;
}

export function LyricsEditor({ lyrics, onChange, onProcess, isProcessing, hasAudio }: LyricsEditorProps) {
  const [activeTab, setActiveTab] = useState('editor');
  const [processingProgress, setProcessingProgress] = useState(0);

  // Simulate processing progress
  if (isProcessing && processingProgress < 100) {
    setTimeout(() => {
      setProcessingProgress(prev => Math.min(prev + 10, 90));
    }, 500);
  }

  const linesCount = lyrics.split('\n').filter(line => line.trim()).length;
  const wordsCount = lyrics.split(/\s+/).filter(word => word.trim()).length;
  const charCount = lyrics.length;

  const exampleLyrics = `[Verse 1]
I've been waiting for a lifetime
For this moment to arrive
Every step has led me closer
To the dream that keeps me alive

[Chorus]
This is our time, this is our chance
To show the world what we can do
No more waiting, no more doubt
I'm ready to break on through

[Verse 2]
The road was long and winding
Full of obstacles and pain
But every fall just made me stronger
Like the sunshine after rain

[Chorus]
This is our time, this is our chance
To show the world what we can do
No more waiting, no more doubt
I'm ready to break on through

[Bridge]
When the music starts to play
All my fears just fade away
This is where I'm meant to be
Living out my melody`;

  return (
    <div className="space-y-6">
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-400" />
            Lyrics Editor
          </CardTitle>
          <CardDescription className="text-gray-400">
            Add your song lyrics for AI-powered synchronization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 bg-slate-700/50">
              <TabsTrigger value="editor" className="data-[state=active]:bg-purple-600">
                Editor
              </TabsTrigger>
              <TabsTrigger value="analysis" className="data-[state=active]:bg-purple-600">
                Analysis
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="editor" className="space-y-4 mt-6">
              <div className="space-y-4">
                <Textarea
                  placeholder="Enter your song lyrics here...

Example format:
[Verse 1]
Your lyrics here
Line by line

[Chorus]
Chorus lyrics here

[Verse 2]
More lyrics..."
                  value={lyrics}
                  onChange={(e) => onChange(e.target.value)}
                  className="min-h-[400px] bg-slate-700/50 border-gray-600 text-white font-mono text-sm resize-none custom-scrollbar"
                />

                <div className="flex flex-wrap gap-2 text-sm text-gray-400">
                  <Badge variant="outline" className="border-purple-500/50 text-purple-400">
                    <FileText className="w-3 h-3 mr-1" />
                    {linesCount} lines
                  </Badge>
                  <Badge variant="outline" className="border-blue-500/50 text-blue-400">
                    <Zap className="w-3 h-3 mr-1" />
                    {wordsCount} words
                  </Badge>
                  <Badge variant="outline" className="border-green-500/50 text-green-400">
                    {charCount} characters
                  </Badge>
                </div>

                {!lyrics && (
                  <div className="p-4 bg-slate-700/30 rounded-lg border border-dashed border-gray-600">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <span className="text-sm font-medium text-purple-400">Need inspiration?</span>
                    </div>
                    <p className="text-sm text-gray-400 mb-3">
                      Try our example lyrics to see how the AI synchronization works
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onChange(exampleLyrics)}
                      className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
                    >
                      Use Example Lyrics
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="analysis" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-700/30 rounded-lg text-center">
                  <div className="text-2xl font-bold text-white">{linesCount}</div>
                  <div className="text-sm text-gray-400">Lines</div>
                </div>
                <div className="p-4 bg-slate-700/30 rounded-lg text-center">
                  <div className="text-2xl font-bold text-white">{wordsCount}</div>
                  <div className="text-sm text-gray-400">Words</div>
                </div>
                <div className="p-4 bg-slate-700/30 rounded-lg text-center">
                  <div className="text-2xl font-bold text-white">{charCount}</div>
                  <div className="text-sm text-gray-400">Characters</div>
                </div>
                <div className="p-4 bg-slate-700/30 rounded-lg text-center">
                  <div className="text-2xl font-bold text-white">
                    {Math.ceil(wordsCount / 120)}
                  </div>
                  <div className="text-sm text-gray-400">Est. Minutes</div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-white font-medium">Structure Analysis</h4>
                <div className="space-y-2">
                  {lyrics.split('\n').map((line, index) => {
                    const isStructureTag = line.trim().match(/^\[.*\]$/);
                    const isEmpty = !line.trim();
                    
                    if (isEmpty) return null;
                    
                    return (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500 w-8">{index + 1}</span>
                        <span className={`${
                          isStructureTag 
                            ? 'text-purple-400 font-semibold' 
                            : 'text-gray-300'
                        }`}>
                          {line || '(empty)'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Processing Controls */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            AI Synchronization
          </CardTitle>
          <CardDescription className="text-gray-400">
            Process your lyrics with AI-powered timing alignment
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {hasAudio ? (
                <>
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-green-400">Audio tracks ready</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-yellow-400" />
                  <span className="text-sm text-yellow-400">Upload audio files first</span>
                </>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              {lyrics.trim() ? (
                <>
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-green-400">Lyrics ready</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-yellow-400" />
                  <span className="text-sm text-yellow-400">Add lyrics above</span>
                </>
              )}
            </div>
          </div>

          {isProcessing && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-purple-400">
                  {processingProgress < 30 ? 'Analyzing audio duration...' : 
                   processingProgress < 70 ? 'Processing lyrics alignment...' : 
                   'Creating synchronized timing...'}
                </span>
                <span className="text-sm text-purple-400">{processingProgress}%</span>
              </div>
              <Progress value={processingProgress} className="w-full" />
              <div className="text-xs text-gray-500 space-y-1">
                <p>• Analyzing audio duration and structure</p>
                <p>• Creating smooth timing distribution across lyrics</p>
                <p>• Generating word-level synchronization data</p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              onClick={onProcess}
              disabled={!hasAudio || !lyrics.trim() || isProcessing}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 flex-1"
            >
              {isProcessing ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  Processing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Synchronize Lyrics
                </>
              )}
            </Button>
            
            <Button variant="outline" className="border-purple-500/50 text-purple-400">
              <Clock className="w-4 h-4 mr-2" />
              Manual Timing
            </Button>
          </div>

          <div className="text-xs text-gray-500 space-y-1">
            <p>• AI analyzes your audio structure and creates precise timing alignment</p>
            <p>• Processing creates word-level timestamps for smooth synchronization</p>
            <p>• Higher quality audio produces more accurate timing results</p>
            <p>• Works with both vocals and instrumental tracks</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
