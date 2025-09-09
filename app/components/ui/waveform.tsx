
'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface WaveformProps {
  audioUrl?: string;
  className?: string;
  height?: number;
  color?: string;
  progressColor?: string;
  isPlaying?: boolean;
  currentTime?: number;
  onTimeUpdate?: (time: number) => void;
}

export function Waveform({
  audioUrl,
  className,
  height = 80,
  color = '#3b82f6',
  progressColor = '#1d4ed8',
  isPlaying = false,
  currentTime = 0,
  onTimeUpdate
}: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [audioData, setAudioData] = useState<number[]>([]);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (audioUrl) {
      loadAudioData(audioUrl);
    }
  }, [audioUrl]);

  const loadAudioData = async (url: string) => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      const channelData = audioBuffer.getChannelData(0);
      const samples = 1000; // Number of bars in waveform
      const blockSize = Math.floor(channelData.length / samples);
      const filteredData = [];

      for (let i = 0; i < samples; i++) {
        let blockStart = blockSize * i;
        let sum = 0;
        for (let j = 0; j < blockSize; j++) {
          sum += Math.abs(channelData[blockStart + j]);
        }
        filteredData.push(sum / blockSize);
      }

      const multiplier = Math.pow(Math.max(...filteredData), -1);
      const normalizedData = filteredData.map(n => n * multiplier);
      
      setAudioData(normalizedData);
      setDuration(audioBuffer.duration);
    } catch (error) {
      console.error('Error loading audio data:', error);
    }
  };

  useEffect(() => {
    drawWaveform();
  }, [audioData, currentTime, duration]);

  const drawWaveform = () => {
    const canvas = canvasRef.current;
    if (!canvas || audioData.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const heightCanvas = canvas.height;
    const barWidth = width / audioData.length;
    const progressX = (currentTime / duration) * width;

    ctx.clearRect(0, 0, width, heightCanvas);

    audioData.forEach((amplitude, index) => {
      const barHeight = amplitude * heightCanvas * 0.8;
      const x = index * barWidth;
      const y = (heightCanvas - barHeight) / 2;

      ctx.fillStyle = x < progressX ? progressColor : color;
      ctx.fillRect(x, y, barWidth - 1, barHeight);
    });
  };

  const handleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (duration > 0 && onTimeUpdate) {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const percentage = x / canvas.width;
      const newTime = percentage * duration;
      
      onTimeUpdate(newTime);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={height}
      className={cn("w-full cursor-pointer", className)}
      onClick={handleClick}
      style={{ height }}
    />
  );
}
