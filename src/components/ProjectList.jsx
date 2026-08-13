import { useState, useEffect } from 'react'
import { Notebook, CheckCircle, Eye, Link as LinkIcon } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useProjects } from '../hooks/useProjects'

export default function ProjectList({ profile, onSelectProject }) {
  const { projects, loading } = useProjects()
  const [reviewedProjects, setReviewedProjects] = useState(new Set())

  useEffect(() => {
    if (profile) {
      fetchReviewedProjects()
    }
  }, [profile])

  async function fetchReviewedProjects() {
    try {
      const { data, error } = await supabase
        .from('evaluations')
        .select('project_id')
        .eq('evaluator_id', profile.id)

      if (error) throw error

      const reviewedIds = new Set(data.map((e) => e.project_id))
      setReviewedProjects(reviewedIds)
    } catch (error) {
      console.error('Error fetching reviewed projects:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 shrink-0">
          <h2 className="text-base font-semibold text-slate-900">Proyek Tersedia</h2>
          <p className="text-xs text-slate-600 mt-1">
            Pilih proyek untuk dievaluasi
          </p>
        </div>
        <div className="p-6 overflow-y-auto grow">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-slate-200 border-t-slate-900 mx-auto mb-4"></div>
            <p className="text-slate-500 text-sm">Memuat data...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 shrink-0">
        <h2 className="text-base font-semibold text-slate-900">Proyek Tersedia</h2>
        <p className="text-xs text-slate-600 mt-1">
          {projects.length} proyek · {reviewedProjects.size} sudah dinilai
        </p>
      </div>

      <div className="p-4 overflow-y-auto grow">
        {projects.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-300 rounded-lg">
            <Notebook className="text-slate-300 mx-auto mb-3" size={40} />
            <p className="text-slate-600 text-sm font-medium">Belum ada proyek</p>
          </div>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => {
              const isReviewed = reviewedProjects.has(project.id)

              return (
                <div
                  key={project.id}
                  className={`p-4 rounded-lg border transition-all ${
                    isReviewed
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm cursor-pointer'
                  }`}
                  onClick={() => !isReviewed && onSelectProject(project)}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="font-semibold text-slate-900 text-sm flex-1 line-clamp-2">
                      {project.title}
                    </h3>
                    {isReviewed && (
                      <div className="flex items-center gap-1 px-2.5 py-1 bg-green-100 text-green-700 rounded text-xs font-medium shrink-0">
                        <CheckCircle size={14} weight="fill" />
                        <span>Selesai</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {project.pdf_url && (
                      <a
                        href={project.pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-xs font-medium transition-colors"
                      >
                        <Eye size={14} weight="bold" />
                        <span>PDF</span>
                      </a>
                    )}
                    <a
                      href={project.tech_evidence_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition-colors"
                    >
                      <LinkIcon size={14} weight="bold" />
                      <span>Repository</span>
                    </a>
                  </div>

                  {!isReviewed && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <button
                        onClick={() => onSelectProject(project)}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-all"
                      >
                        Beri Penilaian
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
