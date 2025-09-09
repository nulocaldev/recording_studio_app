
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || '1'; // Default user ID

    const projects = await db.project.findMany({
      where: {
        userId: parseInt(userId)
      },
      include: {
        recordings: true,
        lyricsTimings: true
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    // Generate signed URLs for audio files
    const { downloadFile } = await import('@/lib/s3');
    
    const projectsWithUrls = await Promise.all(
      projects.map(async (project: any) => {
        const vocalsUrl = project.vocalsPath ? await downloadFile(project.vocalsPath) : null;
        const instrumentsUrl = project.instrumentsPath ? await downloadFile(project.instrumentsPath) : null;
        
        const recordingsWithUrls = await Promise.all(
          project.recordings.map(async (recording: any) => ({
            ...recording,
            playbackUrl: await downloadFile(recording.audioPath)
          }))
        );

        return {
          ...project,
          vocalsUrl,
          instrumentsUrl,
          recordings: recordingsWithUrls
        };
      })
    );

    return NextResponse.json({
      success: true,
      projects: projectsWithUrls
    });

  } catch (error) {
    console.error('Get projects error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, userId = 1 } = body;

    const project = await db.project.create({
      data: {
        title: title || 'New Project',
        description,
        userId: parseInt(userId.toString())
      }
    });

    return NextResponse.json({
      success: true,
      project
    });

  } catch (error) {
    console.error('Create project error:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}
