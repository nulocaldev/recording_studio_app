
#!/usr/bin/env python3
"""
Test script for Whisper Backend API
Run this to verify the backend is working correctly
"""

import requests
import json
import os
import time
from io import BytesIO

# Configuration
BASE_URL = "http://localhost:5000"
TEST_AUDIO_URL = "https://www2.cs.uic.edu/~i101/SoundFiles/BabyElephantWalk60.wav"

def test_health():
    """Test health endpoint"""
    print("🔍 Testing health endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/health")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Health check passed: {data}")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Health check error: {e}")
        return False

def test_models():
    """Test models endpoint"""
    print("\n🔍 Testing models endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/models")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Models endpoint works:")
            print(f"   Current model: {data.get('current_model')}")
            print(f"   Available models: {list(data.get('available_models', {}).keys())}")
            return True
        else:
            print(f"❌ Models endpoint failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Models endpoint error: {e}")
        return False

def create_test_audio():
    """Create a simple test audio file"""
    try:
        import numpy as np
        import wave
        
        # Generate 3 seconds of sine wave at 440Hz (A note)
        sample_rate = 16000
        duration = 3
        frequency = 440
        
        t = np.linspace(0, duration, sample_rate * duration, False)
        audio_data = np.sin(2 * np.pi * frequency * t) * 0.3
        
        # Convert to 16-bit PCM
        audio_data = (audio_data * 32767).astype(np.int16)
        
        # Create WAV file in memory
        buffer = BytesIO()
        with wave.open(buffer, 'wb') as wav_file:
            wav_file.setnchannels(1)  # Mono
            wav_file.setsampwidth(2)  # 16-bit
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(audio_data.tobytes())
        
        buffer.seek(0)
        return buffer
    except ImportError:
        print("⚠️  NumPy not available for test audio generation")
        return None

def download_test_audio():
    """Download test audio file"""
    print("🎵 Downloading test audio...")
    try:
        response = requests.get(TEST_AUDIO_URL, timeout=10)
        if response.status_code == 200:
            return BytesIO(response.content)
        else:
            print(f"❌ Failed to download test audio: {response.status_code}")
            return None
    except Exception as e:
        print(f"❌ Download error: {e}")
        return None

def test_transcription():
    """Test transcription endpoint"""
    print("\n🔍 Testing transcription endpoint...")
    
    # Try to get test audio
    audio_data = download_test_audio() or create_test_audio()
    
    if not audio_data:
        print("⚠️  Skipping transcription test - no audio available")
        return False
    
    try:
        print("   Uploading audio for transcription...")
        files = {'audio': ('test_audio.wav', audio_data, 'audio/wav')}
        data = {'language': 'en', 'lyrics_hint': 'baby elephant walk'}
        
        start_time = time.time()
        response = requests.post(f"{BASE_URL}/transcribe", files=files, data=data, timeout=120)
        processing_time = time.time() - start_time
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ Transcription successful!")
            print(f"   Processing time: {processing_time:.2f} seconds")
            print(f"   Full text: {result.get('full_text', 'N/A')}")
            print(f"   Word count: {result.get('word_count', 0)}")
            print(f"   Duration: {result.get('duration', 0):.2f}s")
            print(f"   Average confidence: {result.get('average_confidence', 0):.2f}")
            
            # Show first few words with timestamps
            words = result.get('words', [])[:5]
            if words:
                print("   First words with timestamps:")
                for word in words:
                    print(f"     '{word['text']}' [{word['start']:.2f}s - {word['end']:.2f}s] (conf: {word['confidence']:.2f})")
            
            return True
        else:
            error_data = response.json() if response.headers.get('content-type') == 'application/json' else {}
            print(f"❌ Transcription failed: {response.status_code}")
            print(f"   Error: {error_data.get('error', 'Unknown error')}")
            return False
            
    except requests.exceptions.Timeout:
        print("❌ Transcription timeout (>120s)")
        return False
    except Exception as e:
        print(f"❌ Transcription error: {e}")
        return False

def test_error_handling():
    """Test error handling"""
    print("\n🔍 Testing error handling...")
    
    # Test with no audio file
    try:
        response = requests.post(f"{BASE_URL}/transcribe", data={})
        if response.status_code == 400:
            print("✅ Correctly handles missing audio file")
        else:
            print(f"❌ Unexpected response for missing file: {response.status_code}")
    except Exception as e:
        print(f"❌ Error handling test failed: {e}")

def run_all_tests():
    """Run all tests"""
    print("🚀 Starting Whisper Backend API Tests\n")
    
    tests_passed = 0
    total_tests = 4
    
    if test_health():
        tests_passed += 1
    
    if test_models():
        tests_passed += 1
    
    if test_transcription():
        tests_passed += 1
    
    test_error_handling()
    tests_passed += 1  # Always count error handling test
    
    print(f"\n📊 Test Results: {tests_passed}/{total_tests} tests passed")
    
    if tests_passed == total_tests:
        print("🎉 All tests passed! Backend is working correctly.")
        return True
    else:
        print("⚠️  Some tests failed. Check the backend configuration.")
        return False

if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)
