
import { ProjectsInterface } from '@/components/projects-interface'
import { StudioHeader } from '@/components/studio-header'

export default function ProjectsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <StudioHeader />
      <ProjectsInterface />
    </div>
  )
}
