
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  FolderOpen, 
  Plus, 
  Search, 
  Music, 
  Clock, 
  Play, 
  MoreVertical,
  Trash2,
  Edit,
  Download,
  Mic,
  Radio
} from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/hooks/use-toast';
import { formatTime } from '@/lib/audio-utils';
import { Project, Recording } from '@/lib/types';
import Link from 'next/link';

export function ProjectsInterface() {
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const response = await fetch('/api/projects');
      if (!response.ok) throw new Error('Failed to load projects');
      
      const data = await response.json();
      setProjects(data.projects || []);
    } catch (error) {
      console.error('Load projects error:', error);
      toast({
        title: 'Failed to load projects',
        description: 'Please try refreshing the page',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const deleteProject = async (projectId: number) => {
    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error('Failed to delete project');
      
      setProjects(prev => prev.filter(p => p.id !== projectId));
      toast({
        title: 'Project deleted',
        description: 'Project and all associated files have been removed',
      });
    } catch (error) {
      console.error('Delete project error:', error);
      toast({
        title: 'Failed to delete project',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const filteredProjects = projects.filter(project =>
    project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            <FolderOpen className="w-8 h-8 text-purple-400" />
            Your Projects
          </h1>
          <p className="text-gray-400 mt-2">
            Manage your recording studio projects and tracks
          </p>
        </div>
        
        <Link href="/studio">
          <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700">
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </Link>
      </div>

      {/* Search */}
      <Card className="bg-slate-800/50 border-purple-500/20">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-700 border-gray-600 text-white"
            />
          </div>
        </CardContent>
      </Card>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <Card className="bg-slate-800/50 border-purple-500/20">
          <CardContent className="text-center py-12">
            <Music className="w-16 h-16 mx-auto mb-4 text-gray-500" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {projects.length === 0 ? 'No projects yet' : 'No projects match your search'}
            </h3>
            <p className="text-gray-400 mb-6">
              {projects.length === 0 
                ? 'Start creating amazing cover songs with our AI-powered studio'
                : 'Try adjusting your search terms'
              }
            </p>
            {projects.length === 0 && (
              <Link href="/studio">
                <Button className="bg-gradient-to-r from-purple-600 to-pink-600">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Project
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onDelete={() => deleteProject(project.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ProjectCardProps {
  project: Project & { recordings?: Recording[], vocalsUrl?: string, instrumentsUrl?: string };
  onDelete: () => void;
}

function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const hasAudio = !!(project.vocalsUrl || project.instrumentsUrl);
  const recordingCount = project.recordings?.length || 0;
  const isProcessed = project.isProcessed;

  return (
    <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/40 transition-all duration-300 group">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center">
              <Music className="w-5 h-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-white text-lg line-clamp-1">
                {project.title}
              </CardTitle>
              <CardDescription className="text-gray-400 text-sm">
                {project.description || 'No description'}
              </CardDescription>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-400"
            onClick={(e) => {
              e.preventDefault();
              onDelete();
            }}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 mt-3">
          {isProcessed ? (
            <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
              Synchronized
            </Badge>
          ) : (
            <Badge variant="outline" className="border-yellow-500/50 text-yellow-400">
              In Progress
            </Badge>
          )}
          
          {hasAudio && (
            <Badge variant="outline" className="border-blue-500/50 text-blue-400">
              <Radio className="w-3 h-3 mr-1" />
              Audio Ready
            </Badge>
          )}
          
          {recordingCount > 0 && (
            <Badge variant="outline" className="border-purple-500/50 text-purple-400">
              <Mic className="w-3 h-3 mr-1" />
              {recordingCount} Recording{recordingCount !== 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Project Stats */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="text-center p-2 bg-slate-700/30 rounded-lg">
            <div className="text-lg font-semibold text-white">
              {project.lyrics?.split('\n').filter(line => line.trim()).length || 0}
            </div>
            <div className="text-gray-400">Lines</div>
          </div>
          <div className="text-center p-2 bg-slate-700/30 rounded-lg">
            <div className="text-lg font-semibold text-white">{recordingCount}</div>
            <div className="text-gray-400">Takes</div>
          </div>
        </div>

        {/* Recent Recordings */}
        {project.recordings && project.recordings.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm text-gray-400">Recent Recordings</div>
            {project.recordings.slice(0, 2).map((recording) => (
              <div key={recording.id} className="flex items-center gap-2 p-2 bg-slate-700/30 rounded text-sm">
                <Play className="w-3 h-3 text-purple-400" />
                <span className="text-white flex-1 truncate">{recording.title}</span>
                <span className="text-gray-400">
                  {recording.duration ? formatTime(recording.duration) : '--:--'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Link href={`/studio?project=${project.id}`} className="flex-1">
            <Button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700">
              <Edit className="w-4 h-4 mr-2" />
              Open Studio
            </Button>
          </Link>
          
          {recordingCount > 0 && (
            <Button variant="outline" size="sm" className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20">
              <Download className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Timestamp */}
        <div className="text-xs text-gray-500 flex items-center gap-1 pt-2 border-t border-slate-700/50">
          <Clock className="w-3 h-3" />
          Updated {new Date(project.updatedAt).toLocaleDateString()}
        </div>
      </CardContent>
    </Card>
  );
}
