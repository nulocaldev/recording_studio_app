
"""
Whisper AI Backend Service for RecordingStudio App
Provides real-time speech-to-text with word-level timestamps
"""

import os
import tempfile
import logging
from datetime import datetime
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import whisper
import torch
import torchaudio
from werkzeug.utils import secure_filename
import hashlib

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
CORS(app)  # Enable CORS for Next.js frontend

# Configuration
MAX_FILE_SIZE = 100 * 1024 * 1024  # 100MB max file size
ALLOWED_EXTENSIONS = {'mp3', 'wav', 'ogg', 'flac', 'm4a', 'webm'}
UPLOAD_FOLDER = tempfile.gettempdir()

# Global model cache
whisper_model = None
model_name = 'base'  # Options: tiny, base, small, medium, large

def load_whisper_model():
    """Load Whisper model with caching"""
    global whisper_model
    if whisper_model is None:
        logger.info(f"Loading Whisper model: {model_name}")
        whisper_model = whisper.load_model(model_name)
        logger.info("Whisper model loaded successfully")
    return whisper_model

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def preprocess_audio(file_path):
    """Preprocess audio for optimal Whisper performance"""
    try:
        # Load audio with torchaudio for better compatibility
        waveform, sample_rate = torchaudio.load(file_path)
        
        # Convert to mono if stereo
        if waveform.shape[0] > 1:
            waveform = torch.mean(waveform, dim=0, keepdim=True)
        
        # Resample to 16kHz if needed (Whisper's preferred rate)
        if sample_rate != 16000:
            resampler = torchaudio.transforms.Resample(sample_rate, 16000)
            waveform = resampler(waveform)
        
        # Save preprocessed audio
        preprocessed_path = file_path.replace('.', '_preprocessed.')
        torchaudio.save(preprocessed_path, waveform, 16000)
        
        return preprocessed_path, waveform.shape[1] / 16000  # Return path and duration
    except Exception as e:
        logger.error(f"Audio preprocessing error: {str(e)}")
        return file_path, None

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': whisper_model is not None,
        'model_name': model_name,
        'timestamp': datetime.utcnow().isoformat()
    })

@app.route('/transcribe', methods=['POST'])
def transcribe_audio():
    """Main transcription endpoint with word-level timestamps"""
    try:
        # Validate request
        if 'audio' not in request.files:
            return jsonify({'error': 'No audio file provided'}), 400
        
        file = request.files['audio']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': f'File type not allowed. Supported: {ALLOWED_EXTENSIONS}'}), 400
        
        # Check file size
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)
        
        if file_size > MAX_FILE_SIZE:
            return jsonify({'error': f'File too large. Max size: {MAX_FILE_SIZE//1024//1024}MB'}), 400
        
        # Get optional parameters
        language = request.form.get('language', 'en')
        lyrics_hint = request.form.get('lyrics_hint', '')  # Expected lyrics for better accuracy
        
        logger.info(f"Processing audio file: {file.filename} ({file_size} bytes)")
        
        # Save uploaded file
        filename = secure_filename(file.filename)
        file_hash = hashlib.md5(file.read()).hexdigest()[:8]
        file.seek(0)  # Reset file pointer
        
        temp_filename = f"{file_hash}_{filename}"
        temp_path = os.path.join(UPLOAD_FOLDER, temp_filename)
        file.save(temp_path)
        
        try:
            # Preprocess audio
            processed_path, duration = preprocess_audio(temp_path)
            
            # Load Whisper model
            model = load_whisper_model()
            
            # Prepare transcription options
            transcribe_options = {
                'language': language if language != 'auto' else None,
                'task': 'transcribe',
                'word_timestamps': True,
                'verbose': False,
                'temperature': 0.0,  # More deterministic results
                'compression_ratio_threshold': 2.4,
                'logprob_threshold': -1.0,
                'no_speech_threshold': 0.6
            }
            
            # Add word boost if lyrics hint provided
            if lyrics_hint.strip():
                words = lyrics_hint.lower().split()
                # Whisper doesn't have direct word boosting, but we can use the hint for post-processing
                transcribe_options['initial_prompt'] = lyrics_hint[:200]  # First 200 chars as prompt
            
            logger.info("Starting Whisper transcription...")
            result = model.transcribe(processed_path, **transcribe_options)
            
            # Extract word-level timestamps
            words = []
            confidence_scores = []
            
            for segment in result.get('segments', []):
                segment_confidence = segment.get('avg_logprob', -1.0)
                
                for word_info in segment.get('words', []):
                    word_text = word_info.get('word', '').strip()
                    if word_text:  # Skip empty words
                        words.append({
                            'text': word_text,
                            'start': round(word_info.get('start', 0), 3),
                            'end': round(word_info.get('end', 0), 3),
                            'confidence': min(max((segment_confidence + 5) / 5, 0), 1)  # Normalize to 0-1
                        })
                        confidence_scores.append(words[-1]['confidence'])
            
            # Calculate overall metrics
            total_duration = result.get('duration', duration or 0)
            avg_confidence = sum(confidence_scores) / len(confidence_scores) if confidence_scores else 0
            full_text = result.get('text', '').strip()
            
            # Post-process if lyrics hint provided
            if lyrics_hint.strip() and words:
                words = align_with_lyrics_hint(words, lyrics_hint)
            
            response_data = {
                'success': True,
                'words': words,
                'full_text': full_text,
                'duration': round(total_duration, 3),
                'word_count': len(words),
                'average_confidence': round(avg_confidence, 3),
                'language': result.get('language', language),
                'processing_time': f"Processed {len(words)} words",
                'model_used': model_name
            }
            
            logger.info(f"Transcription complete: {len(words)} words, {total_duration:.1f}s duration")
            return jsonify(response_data)
        
        finally:
            # Cleanup temporary files
            try:
                if os.path.exists(temp_path):
                    os.unlink(temp_path)
                if 'processed_path' in locals() and processed_path != temp_path and os.path.exists(processed_path):
                    os.unlink(processed_path)
            except Exception as cleanup_error:
                logger.warning(f"Cleanup error: {cleanup_error}")
    
    except Exception as e:
        logger.error(f"Transcription error: {str(e)}")
        return jsonify({
            'error': 'Transcription failed',
            'details': str(e),
            'success': False
        }), 500

def align_with_lyrics_hint(words, lyrics_hint):
    """Align transcribed words with expected lyrics for better accuracy"""
    try:
        from difflib import SequenceMatcher
        
        # Get expected words
        expected_words = lyrics_hint.lower().split()
        transcribed_words = [w['text'].lower().strip() for w in words]
        
        # Use sequence matching to align
        matcher = SequenceMatcher(None, expected_words, transcribed_words)
        
        aligned_words = []
        for tag, i1, i2, j1, j2 in matcher.get_opcodes():
            if tag == 'equal' or tag == 'replace':
                # Use expected words but keep timing from transcribed
                for k, idx in enumerate(range(j1, j2)):
                    if idx < len(words):
                        word_data = words[idx].copy()
                        if i1 + k < len(expected_words):
                            word_data['text'] = expected_words[i1 + k]
                            word_data['confidence'] *= 1.1  # Boost confidence for matched words
                        aligned_words.append(word_data)
        
        return aligned_words if aligned_words else words
    except Exception:
        return words  # Fall back to original on any error

@app.route('/models', methods=['GET'])
def available_models():
    """List available Whisper models"""
    models = {
        'tiny': {'size': '39MB', 'speed': 'Very Fast', 'accuracy': 'Low'},
        'base': {'size': '74MB', 'speed': 'Fast', 'accuracy': 'Good'},
        'small': {'size': '244MB', 'speed': 'Medium', 'accuracy': 'Better'},
        'medium': {'size': '769MB', 'speed': 'Slow', 'accuracy': 'High'},
        'large': {'size': '1550MB', 'speed': 'Very Slow', 'accuracy': 'Highest'}
    }
    
    return jsonify({
        'current_model': model_name,
        'available_models': models,
        'supported_languages': ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ja', 'ko', 'zh', 'auto']
    })

@app.route('/switch-model', methods=['POST'])
def switch_model():
    """Switch Whisper model (requires restart for production)"""
    global whisper_model, model_name
    
    data = request.get_json()
    new_model = data.get('model', 'base')
    
    valid_models = ['tiny', 'base', 'small', 'medium', 'large']
    if new_model not in valid_models:
        return jsonify({'error': f'Invalid model. Choose from: {valid_models}'}), 400
    
    try:
        logger.info(f"Switching from {model_name} to {new_model}")
        whisper_model = None  # Clear cache
        model_name = new_model
        load_whisper_model()  # Load new model
        
        return jsonify({
            'success': True,
            'new_model': model_name,
            'message': f'Successfully switched to {model_name} model'
        })
    except Exception as e:
        return jsonify({'error': f'Failed to switch model: {str(e)}'}), 500

if __name__ == '__main__':
    # Load model on startup
    load_whisper_model()
    
    # Run the app
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('DEBUG', 'False').lower() == 'true'
    
    logger.info(f"Starting Whisper Backend Service on port {port}")
    app.run(host='0.0.0.0', port=port, debug=debug, threaded=True)
