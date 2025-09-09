
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Settings } from 'lucide-react';
import Link from 'next/link';

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/studio">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Studio
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Settings className="w-8 h-8 text-purple-400" />
            Settings
          </h1>
        </div>

        <div className="grid gap-6">
          <Card className="bg-slate-800/50 border-purple-500/20">
            <CardHeader>
              <CardTitle className="text-white">Audio Settings</CardTitle>
              <CardDescription>Configure audio processing preferences</CardDescription>
            </CardHeader>
            <CardContent className="text-gray-300">
              <p>Audio settings will be available in future updates.</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-purple-500/20">
            <CardHeader>
              <CardTitle className="text-white">Project Settings</CardTitle>
              <CardDescription>Manage your projects and preferences</CardDescription>
            </CardHeader>
            <CardContent className="text-gray-300">
              <p>Project management features coming soon.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
