
import { Music, Mic, Radio, Sparkles, Upload, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { StudioHeader } from '@/components/studio-header'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <StudioHeader />
      
      {/* Hero Section */}
      <section className="relative py-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex justify-center mb-8">
            <div className="p-4 rounded-full bg-gradient-to-r from-purple-600 to-pink-600">
              <Music className="w-16 h-16 text-white" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6">
            Professional
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              {" "}Recording Studio
            </span>
          </h1>
          
          <p className="text-xl text-gray-300 mb-12 max-w-3xl mx-auto">
            Create stunning cover songs with AI-powered lyrics synchronization, 
            professional mixing console, and Smule-style karaoke features
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/studio">
              <Button size="lg" className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-4 text-lg">
                <Play className="w-5 h-5 mr-2" />
                Start Recording
              </Button>
            </Link>
            <Link href="/projects">
              <Button size="lg" variant="outline" className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white px-8 py-4 text-lg">
                <Radio className="w-5 h-5 mr-2" />
                View Projects
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-white mb-16">
            Professional Studio Features
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* AI Lyrics Sync */}
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/40 transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white">AI Lyrics Synchronization</CardTitle>
                <CardDescription className="text-gray-400">
                  Automatic word-level timing alignment using advanced neural networks
                </CardDescription>
              </CardHeader>
              <CardContent className="text-gray-300">
                Advanced AI analyzes your audio and creates precise timestamps for karaoke-style displays
              </CardContent>
            </Card>

            {/* 2-Track Mixing */}
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/40 transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 flex items-center justify-center mb-4">
                  <Radio className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white">Professional Mixing Console</CardTitle>
                <CardDescription className="text-gray-400">
                  Real-time 2-track mixing with vocals and instruments
                </CardDescription>
              </CardHeader>
              <CardContent className="text-gray-300">
                Individual volume controls, mute/unmute toggles, and master volume control
              </CardContent>
            </Card>

            {/* Upload System */}
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/40 transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-green-600 to-emerald-600 flex items-center justify-center mb-4">
                  <Upload className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white">Audio Upload & Processing</CardTitle>
                <CardDescription className="text-gray-400">
                  Support for MP3, WAV, and OGG formats
                </CardDescription>
              </CardHeader>
              <CardContent className="text-gray-300">
                Upload separate vocals and backing tracks for professional mixing
              </CardContent>
            </Card>

            {/* Recording Interface */}
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/40 transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-red-600 to-pink-600 flex items-center justify-center mb-4">
                  <Mic className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white">Live Recording Studio</CardTitle>
                <CardDescription className="text-gray-400">
                  Real-time recording with pitch guidance
                </CardDescription>
              </CardHeader>
              <CardContent className="text-gray-300">
                Professional microphone input, monitoring, and metronome features
              </CardContent>
            </Card>

            {/* Karaoke Display */}
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/40 transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-yellow-600 to-orange-600 flex items-center justify-center mb-4">
                  <Music className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white">Animated Karaoke Display</CardTitle>
                <CardDescription className="text-gray-400">
                  Smule-style word highlighting and themes
                </CardDescription>
              </CardHeader>
              <CardContent className="text-gray-300">
                Multiple visual themes with smooth animations and synchronized scrolling
              </CardContent>
            </Card>

            {/* Export Features */}
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/40 transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center mb-4">
                  <Play className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white">Professional Export</CardTitle>
                <CardDescription className="text-gray-400">
                  Audio and video export in multiple formats
                </CardDescription>
              </CardHeader>
              <CardContent className="text-gray-300">
                MP3/WAV audio export and MP4 video with animated lyrics
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Create Amazing Cover Songs?
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            Start your musical journey with our professional AI-powered recording studio
          </p>
          <Link href="/studio">
            <Button size="lg" className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-12 py-4 text-xl">
              <Mic className="w-6 h-6 mr-3" />
              Launch Studio
            </Button>
          </Link>
        </div>
      </section>
    </div>
  )
}
