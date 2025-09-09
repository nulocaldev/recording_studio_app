
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const projectId = parseInt(params.id);

    const project = await db.project.findUnique({
      where: { id: projectId },
      include: {
        recordings: true,
        lyricsTimings: {
          orderBy: [
            { lineIndex: 'asc' },
            { wordIndex: 'asc' }
          ]
        }
      }
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Generate signed URLs for audio files
    const { downloadFile } = await import('@/lib/s3');
    
    const vocalsUrl = project.vocalsPath ? await downloadFile(project.vocalsPath) : null;
    const instrumentsUrl = project.instrumentsPath ? await downloadFile(project.instrumentsPath) : null;
    
    const recordingsWithUrls = await Promise.all(
      project.recordings.map(async (recording: any) => ({
        ...recording,
        playbackUrl: await downloadFile(recording.audioPath)
      }))
    );

    return NextResponse.json({
      success: true,
      project: {
        ...project,
        vocalsUrl,
        instrumentsUrl,
        recordings: recordingsWithUrls
      }
    });

  } catch (error) {
    console.error('Get project error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const projectId = parseInt(params.id);
    const body = await request.json();

    const project = await db.project.update({
      where: { id: projectId },
      data: body
    });

    return NextResponse.json({
      success: true,
      project
    });

  } catch (error) {
    console.error('Update project error:', error);
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const projectId = parseInt(params.id);

    // Delete associated files from S3
    const project = await db.project.findUnique({
      where: { id: projectId },
      include: { recordings: true }
    });

    if (project) {
      const { deleteFile } = await import('@/lib/s3');
      
      // Delete project audio files
      if (project.vocalsPath) {
        await deleteFile(project.vocalsPath).catch(console.warn);
      }
      if (project.instrumentsPath) {
        await deleteFile(project.instrumentsPath).catch(console.warn);
      }
      
      // Delete recording files
      for (const recording of project.recordings) {
        await deleteFile(recording.audioPath).catch(console.warn);
        if (recording.videoPath) {
          await deleteFile(recording.videoPath).catch(console.warn);
        }
      }
    }

    await db.project.delete({
      where: { id: projectId }
    });

    return NextResponse.json({
      success: true,
      message: 'Project deleted successfully'
    });

  } catch (error) {
    console.error('Delete project error:', error);
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    );
  }
}
