
import { NextRequest, NextResponse } from 'next/server';
import { uploadFile } from '@/lib/s3';
import { validateAudioFile } from '@/lib/audio-utils';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('audio') as File;
    const type = formData.get('type') as string;

    if (!file) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    if (!type || !['vocals', 'instruments'].includes(type)) {
      return NextResponse.json({ error: 'Invalid audio type' }, { status: 400 });
    }

    // Validate the audio file
    try {
      await validateAudioFile(file);
    } catch (validationError) {
      return NextResponse.json({ 
        error: validationError instanceof Error ? validationError.message : 'Invalid audio file' 
      }, { status: 400 });
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Generate a clean filename
    const timestamp = Date.now();
    const extension = file.name.split('.').pop()?.toLowerCase() || 'mp3';
    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileName = `${type}_${timestamp}_${cleanName}`;

    // Upload to S3
    const cloudPath = await uploadFile(buffer, fileName);

    // Generate a signed URL for immediate access
    const { downloadFile } = await import('@/lib/s3');
    const signedUrl = await downloadFile(cloudPath);

    return NextResponse.json({
      success: true,
      cloudPath,
      url: signedUrl,
      fileName,
      type,
      size: file.size,
      duration: null // Will be calculated on client side
    });

  } catch (error) {
    console.error('Audio upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload audio file' },
      { status: 500 }
    );
  }
}
