import React from 'react'
import { Plus, Rocket, FolderKanban, ArrowRight, Clock, CheckCircle2, Sparkles, Trash2 } from 'lucide-react'
import { useProjectStore } from '../core/store/projectStore'
import { useUIStore } from '../core/store/uiStore'

const statusLabels: Record<string, { label: string; color: string; bg: string }> = {
  planning: { label: 'วางแผน', color: 'text-amber-400', bg: 'bg-amber-500/15' },
  development: { label: 'กำลังพัฒนา', color: 'text-blue-400', bg: 'bg-blue-500/15' },
  testing: { label: 'ทดสอบ', color: 'text-purple-400', bg: 'bg-purple-500/15' },
  deployed: { label: 'เปิดใช้งาน', color: 'text-emerald-400', bg: 'bg-emerald-500/15' },
}

export function ProjectsPage() {
  const { projects, currentProject, setCurrentProject } = useProjectStore()
  const { setActivePage } = useUIStore()

  const startWizard = () => {
    setActivePage('wizard')
  }

  const openProject = (project: typeof projects[0]) => {
    setCurrentProject(project)
    setActivePage('kanban')
  }

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">โปรเจกต์</h1>
          <p className="text-surface-400 text-sm mt-1">จัดการโปรเจกต์และแผนงานของคุณ</p>
        </div>
        <button
          onClick={startWizard}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 
                     text-white rounded-lg transition-colors font-medium"
        >
          <Plus size={18} />
          สร้างโปรเจกต์ใหม่
        </button>
      </div>

      {/* Wizard Hero Card */}
      {projects.length === 0 && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-600/20 via-surface-800 to-secondary-600/20 border border-primary-500/20 p-8">
          <div className="relative z-10 text-center max-w-lg mx-auto">
            <div className="text-5xl mb-4">🚀</div>
            <h2 className="text-xl font-bold text-white mb-2">เริ่มต้นด้วย Project Wizard</h2>
            <p className="text-surface-400 mb-6">
              ตอบคำถามไม่กี่ข้อ ระบบจะสร้างแผนงาน โครงสร้างโปรเจกต์ 
              Kanban Board และเอกสารสำหรับส่งต่อให้ AI โดยอัตโนมัติ
            </p>
            <div className="grid grid-cols-4 gap-3 mb-6">
              {[
                { icon: '📋', label: 'เก็บ Requirement' },
                { icon: '🏗️', label: 'สถาปัตยกรรม' },
                { icon: '🗺️', label: 'Roadmap' },
                { icon: '🤖', label: 'AI Prompt' },
              ].map((item, i) => (
                <div key={i} className="bg-surface-700/50 rounded-xl p-3 text-center">
                  <div className="text-2xl mb-1">{item.icon}</div>
                  <div className="text-xs text-surface-400">{item.label}</div>
                </div>
              ))}
            </div>
            <button
              onClick={startWizard}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 
                         text-white rounded-xl transition-all font-medium shadow-lg shadow-primary-600/25"
            >
              <Rocket size={18} />
              เริ่มต้น Project Wizard
              <ArrowRight size={16} />
            </button>
          </div>
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary-500/5 rounded-full blur-3xl" />
        </div>
      )}

      {/* Project List */}
      {projects.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <FolderKanban size={18} className="text-primary-400" />
              โปรเจกต์ทั้งหมด ({projects.length})
            </h2>
            <button
              onClick={startWizard}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-surface-700 hover:bg-surface-600 
                         text-surface-300 hover:text-white rounded-lg transition-colors"
            >
              <Plus size={14} /> ใหม่
            </button>
          </div>

          <div className="grid gap-4">
            {projects.map(project => {
              const status = statusLabels[project.status] || statusLabels.planning
              const featureCount = project.requirement?.features?.length || 0
              const docCount = project.documents.length

              return (
                <div
                  key={project.id}
                  onClick={() => openProject(project)}
                  className="group card-hover cursor-pointer bg-surface-800 border border-surface-700/50 
                             rounded-xl p-5 hover:border-primary-500/30 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-white group-hover:text-primary-400 transition-colors truncate">
                          {project.name}
                        </h3>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color} ${status.bg}`}>
                          {status.label}
                        </span>
                      </div>
                      {project.description && (
                        <p className="text-sm text-surface-400 line-clamp-2 mb-3">{project.description}</p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-surface-500">
                        <span className="flex items-center gap-1">
                          <Clock size={12} />
                          {formatDate(project.createdAt)}
                        </span>
                        {featureCount > 0 && (
                          <span className="flex items-center gap-1">
                            <CheckCircle2 size={12} />
                            {featureCount} ฟีเจอร์
                          </span>
                        )}
                        {docCount > 0 && (
                          <span className="flex items-center gap-1">
                            <Sparkles size={12} />
                            {docCount} เอกสาร
                          </span>
                        )}
                        {project.board && (
                          <span className="flex items-center gap-1">
                            <FolderKanban size={12} />
                            Kanban
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight size={18} className="text-surface-600 group-hover:text-primary-400 transition-colors mt-1 ml-3" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
