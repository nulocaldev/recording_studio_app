
import { NextRequest, NextResponse } from 'next/server';
import { uploadFile } from '@/lib/s3';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const recordingFile = formData.get('recording') as File;
    const projectId = formData.get('projectId') as string;
    const title = formData.get('title') as string;
    const settingsJson = formData.get('settings') as string;

    if (!recordingFile) {
      return NextResponse.json({ error: 'No recording file provided' }, { status: 400 });
    }

    // Convert file to buffer
    const arrayBuffer = await recordingFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Generate filename
    const timestamp = Date.now();
    const fileName = `recording_${timestamp}.webm`;

    // Upload to S3
    const cloudPath = await uploadFile(buffer, fileName);

    // Parse settings
    let settings = {};
    try {
      settings = settingsJson ? JSON.parse(settingsJson) : {};
    } catch (error) {
      console.warn('Invalid settings JSON, using defaults');
    }

    // Calculate approximate duration (basic estimation)
    const duration = buffer.length / (16000 * 2); // Rough estimate for WebM

    // Save recording to database
    const recording = await db.recording.create({
      data: {
        projectId: projectId ? parseInt(projectId) : 1,
        userId: 1, // Temporary user ID
        title: title || `Recording ${new Date().toLocaleString()}`,
        audioPath: cloudPath,
        duration,
        settings: settings as any,
        exportFormat: 'webm',
        aspectRatio: '16:9'
      }
    });

    // Generate signed URL for playback
    const { downloadFile } = await import('@/lib/s3');
    const playbackUrl = await downloadFile(cloudPath);

    return NextResponse.json({
      success: true,
      recording: {
        id: recording.id,
        title: recording.title,
        audioPath: recording.audioPath,
        playbackUrl,
        duration: recording.duration,
        createdAt: recording.createdAt
      }
    });

  } catch (error) {
    console.error('Save recording error:', error);
    return NextResponse.json(
      { error: 'Failed to save recording' },
      { status: 500 }
    );
  }
}
