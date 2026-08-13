import { Trophy, Medal, Eye, Link } from '@phosphor-icons/react'
import { useLeaderboard } from '../hooks/useLeaderboard'
import { getCategoryColor } from '../utils/helpers'

export default function Leaderboard() {
  const { rankings, loading } = useLeaderboard()

  if (loading) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 shrink-0">
          <h2 className="text-lg font-semibold text-slate-900">
            Peringkat Proyek
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Berdasarkan skor SAW rata-rata
          </p>
        </div>
        <div className="p-6 overflow-y-auto grow">
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-slate-200 border-t-slate-900 mx-auto mb-4"></div>
            <p className="text-slate-500 text-sm">Memuat data...</p>
          </div>
        </div>
      </div>
    )
  }

  if (rankings.length === 0) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 shrink-0">
          <h2 className="text-lg font-semibold text-slate-900">
            Peringkat Proyek
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Berdasarkan skor SAW rata-rata
          </p>
        </div>
        <div className="p-6 overflow-y-auto grow">
          <div className="text-center py-16 border border-dashed border-slate-300 rounded-lg">
            <Medal className="text-slate-300 mx-auto mb-3" size={40} />
            <p className="text-slate-600 text-sm font-medium">Belum ada data</p>
          </div>
        </div>
      </div>
    )
  }

  const getRankBadge = (rank, hasScore) => {
    if (!hasScore) return null
    
    if (rank === 1) {
      return (
        <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-lg">1</span>
        </div>
      )
    } else if (rank === 2) {
      return (
        <div className="w-10 h-10 bg-slate-400 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-lg">2</span>
        </div>
      )
    } else if (rank === 3) {
      return (
        <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-lg">3</span>
        </div>
      )
    } else {
      return (
        <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center border border-slate-200">
          <span className="text-slate-600 font-semibold text-lg">{rank}</span>
        </div>
      )
    }
  }

  const getCategoryStyle = (avgScore) => {
    if (avgScore === null || avgScore === undefined) return 'bg-slate-100 text-slate-600'
    
    if (avgScore >= 4.00) return 'bg-emerald-100 text-emerald-700'
    if (avgScore >= 3.50) return 'bg-blue-100 text-blue-700'
    if (avgScore >= 3.00) return 'bg-amber-100 text-amber-700'
    return 'bg-red-100 text-red-700'
  }

  const getCategoryLabel = (avgScore) => {
    if (avgScore === null || avgScore === undefined) return 'Belum Dinilai'
    
    if (avgScore >= 4.00) return 'Sangat Direkomendasikan'
    if (avgScore >= 3.50) return 'Direkomendasikan'
    if (avgScore >= 3.00) return 'Cukup'
    return 'Kurang Direkomendasikan'
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 shrink-0">
        <h2 className="text-lg font-semibold text-slate-900">
          Peringkat Proyek
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          {rankings.length} proyek terurut berdasarkan skor SAW
        </p>
      </div>

      <div className="p-4 overflow-y-auto grow bg-slate-50">
        <div className="space-y-3">
          {rankings.map((data, index) => {
            const rank = index + 1
            const hasScore = data.avg_saw_score !== null && data.avg_saw_score > 0
            const score = hasScore ? data.avg_saw_score.toFixed(2) : 'N/A'

            return (
              <div
                key={data.project_id}
                className="p-4 rounded-lg border border-slate-200 transition-all hover:shadow-sm bg-white"
              >
                <div className="flex items-start gap-4">
                  {/* Rank Badge */}
                  <div className="shrink-0">
                    {getRankBadge(rank, hasScore)}
                  </div>

                  {/* Project Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 text-sm mb-2 line-clamp-2">
                      {data.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {/* Score Badge */}
                      <div className={`px-3 py-1.5 rounded-lg ${hasScore ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium opacity-70">Skor</span>
                          <span className="text-base font-bold">
                            {score}
                          </span>
                        </div>
                      </div>

                      {/* Category Badge */}
                      {hasScore && (
                        <div className={`px-3 py-1.5 rounded-lg text-xs font-medium ${getCategoryStyle(data.avg_saw_score)}`}>
                          {getCategoryLabel(data.avg_saw_score)}
                        </div>
                      )}
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-4 text-xs text-slate-600 mb-3">
                      <div className="flex items-center gap-1">
                        <span>Evaluator:</span>
                        <span className="font-semibold text-slate-900">{data.jumlah_evaluator_valid || 0}</span>
                      </div>
                      {data.jumlah_gagal_ceklis > 0 && (
                        <div className="flex items-center gap-1 text-red-600">
                          <span>Gagal validasi:</span>
                          <span className="font-semibold">{data.jumlah_gagal_ceklis}</span>
                        </div>
                      )}
                    </div>

                    {/* Links */}
                    <div className="flex gap-2">
                      {data.pdf_url && (
                        <a
                          href={data.pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-xs font-medium transition-colors"
                        >
                          <Eye size={14} weight="bold" />
                          <span>PDF</span>
                        </a>
                      )}
                      <a
                        href={data.tech_evidence_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition-colors"
                      >
                        <Link size={14} weight="bold" />
                        <span>Repository</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
