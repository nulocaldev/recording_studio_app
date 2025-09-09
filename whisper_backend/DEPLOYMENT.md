
# Whisper Backend Deployment Guide

## 🚀 Quick Deploy on Abacus.AI

### Option 1: Docker Deployment (Recommended)

```bash
# Build Docker image
docker build -t whisper-backend .

# Run container
docker run -p 5000:5000 --name whisper-service whisper-backend
```

### Option 2: Direct Python Deployment

```bash
# Install dependencies
pip install -r requirements.txt

# Start development server
python app.py

# Start production server
gunicorn -c config/gunicorn.conf.py app:app
```

## 🔧 Environment Configuration

Create `.env` file:
```env
PORT=5000
DEBUG=False
WHISPER_MODEL=base
MAX_FILE_SIZE=104857600
CORS_ORIGINS=https://your-frontend-domain.com
```

## 📊 API Endpoints

### Health Check
```
GET /health
Response: {"status": "healthy", "model_loaded": true}
```

### Transcribe Audio
```
POST /transcribe
Content-Type: multipart/form-data

Parameters:
- audio (file): Audio file (mp3, wav, ogg, etc.)
- language (optional): Language code (en, es, fr, etc.)
- lyrics_hint (optional): Expected lyrics for better accuracy

Response:
{
  "success": true,
  "words": [
    {
      "text": "hello",
      "start": 0.5,
      "end": 1.2,
      "confidence": 0.95
    }
  ],
  "full_text": "hello world",
  "duration": 5.5,
  "word_count": 2,
  "average_confidence": 0.92
}
```

### Available Models
```
GET /models
Response: Lists available Whisper models with sizes and speeds
```

## 🔒 Security Considerations

1. **File Upload Limits**: 100MB max file size
2. **CORS Configuration**: Set allowed origins
3. **Rate Limiting**: Implement for production use
4. **Authentication**: Add API key validation if needed

## 📈 Performance Tuning

### Model Selection
- **tiny**: 39MB, fastest, lowest accuracy
- **base**: 74MB, good balance (recommended)
- **small**: 244MB, better accuracy
- **medium**: 769MB, high accuracy
- **large**: 1550MB, highest accuracy

### Hardware Requirements
- **CPU**: 4+ cores recommended
- **RAM**: 4GB+ (base model), 8GB+ (large model)
- **Storage**: 2GB+ free space for models
- **GPU**: Optional CUDA for faster processing

## 🧪 Testing

```bash
# Test health endpoint
curl http://localhost:5000/health

# Test transcription with sample audio
curl -X POST -F "audio=@sample.wav" http://localhost:5000/transcribe

# Test with lyrics hint
curl -X POST -F "audio=@sample.wav" -F "lyrics_hint=hello world" http://localhost:5000/transcribe
```

## 🛠 Troubleshooting

### Common Issues

1. **Model Loading Failed**
   - Check internet connection for first-time download
   - Verify sufficient disk space

2. **Audio Processing Error**
   - Ensure FFmpeg is installed
   - Check file format compatibility

3. **Memory Issues**
   - Use smaller model (tiny/base)
   - Increase worker memory limits

4. **Slow Performance**
   - Use GPU if available
   - Reduce concurrent workers
   - Use smaller audio files

## 🔄 Integration with Next.js App

Add to your Next.js environment:
```env
WHISPER_BACKEND_URL=https://your-whisper-service.abacus.ai
```

The frontend integration code is already prepared in your Next.js app!

## 📊 Monitoring

- Health checks every 30 seconds
- Request logging enabled
- Memory usage monitoring recommended
- Response time tracking suggested

## 🚀 Production Checklist

- [ ] Set `DEBUG=False`
- [ ] Configure proper CORS origins
- [ ] Set up load balancing if needed
- [ ] Enable request logging
- [ ] Monitor resource usage
- [ ] Set up automated backups
- [ ] Configure SSL/TLS
- [ ] Add API rate limiting
