import { useState, useEffect } from 'react'
import { X, Eye, Link as LinkIcon, PaperPlaneTilt, LockKey } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from '../contexts/ToastContext'
import { calculateSAW, DEFAULT_WEIGHTS } from '../utils/helpers'

export default function ReviewForm({ project, profile, onClose }) {
  const [scores, setScores] = useState({
    relevansi: 3,
    kualitas: 3,
    inovasi: 3,
    data: 3,
    analisis: 3,
  })
  const [notes, setNotes] = useState('')
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS)
  const [loading, setLoading] = useState(false)
  const { showToast } = useToast()

  useEffect(() => {
    fetchWeights()
  }, [])

  async function fetchWeights() {
    try {
      const { data, error } = await supabase
        .from('criteria_weights')
        .select('criteria_key, weight')

      if (error) throw error

      if (data && data.length > 0) {
        const weightsMap = {}
        data.forEach((item) => {
          weightsMap[`w_${item.criteria_key}`] = item.weight
        })
        setWeights(weightsMap)
      }
    } catch (error) {
      console.error('Error fetching weights:', error)
    }
  }

  const handleScoreChange = (key, value) => {
    setScores((prev) => ({ ...prev, [key]: parseInt(value) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const totalScore = calculateSAW(scores, weights)

    setLoading(true)

    try {
      const { error } = await supabase.from('evaluations').insert([
        {
          project_id: project.id,
          evaluator_id: profile.id,
          checklist_answers: { verified: true },
          checklist_passed: true,
          score_relevansi: scores.relevansi,
          score_kualitas: scores.kualitas,
          score_inovasi: scores.inovasi,
          score_data: scores.data,
          score_analisis: scores.analisis,
          total_saw_score: totalScore,
          notes: notes.trim() || null,
        },
      ])

      if (error) {
        if (error.code === '23505') {
          showToast('Anda sudah menilai proyek ini sebelumnya', 'error')
        } else {
          throw error
        }
      } else {
        showToast('Penilaian berhasil disimpan', 'success')
        onClose()
      }
    } catch (error) {
      console.error('Error submitting evaluation:', error)
      showToast(error.message || 'Gagal menyimpan penilaian', 'error')
    } finally {
      setLoading(false)
    }
  }

  const criteriaData = [
    { key: 'relevansi', label: 'Relevansi Topik', desc: 'Kesesuaian topik dengan bidang keilmuan' },
    { key: 'kualitas', label: 'Kualitas Proyek & Metode', desc: 'Kualitas implementasi dan metodologi' },
    { key: 'inovasi', label: 'Inovasi', desc: 'Tingkat kebaruan dan kontribusi' },
    { key: 'data', label: 'Kelengkapan Data', desc: 'Kelengkapan dataset dan dokumentasi' },
    { key: 'analisis', label: 'Kemudahan Analisis', desc: 'Kemudahan untuk dianalisis dan direplikasi' },
  ]

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white rounded-lg shadow-sm border border-slate-200">
      {/* Header */}
      <div className="bg-slate-900 text-white px-6 py-4 shrink-0">
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1">
            <h2 className="text-lg font-semibold mb-2 line-clamp-2">
              {project.title}
            </h2>
            <div className="flex flex-wrap gap-2">
              {project.pdf_url && (
                <a
                  href={project.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded text-xs font-medium transition-colors"
                >
                  <Eye size={14} weight="bold" />
                  <span>Lihat PDF</span>
                </a>
              )}
              <a
                href={project.tech_evidence_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded text-xs font-medium transition-colors"
              >
                <LinkIcon size={14} weight="bold" />
                <span>Repository</span>
              </a>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded transition-colors shrink-0"
          >
            <X size={20} weight="bold" />
          </button>
        </div>
      </div>

      {/* Form Content */}
      <div className="p-6 overflow-y-auto grow">
        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-6">
          {/* Criteria Section */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-1">Penilaian Kriteria</h3>
            <p className="text-xs text-slate-600 mb-6">Berikan skor 1-5 pada setiap kriteria</p>

            <div className="space-y-5">
              {criteriaData.map((criteria) => (
                <div key={criteria.key}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <label className="block text-sm font-semibold text-slate-800">
                        {criteria.label}
                      </label>
                      <p className="text-xs text-slate-600 mt-0.5">{criteria.desc}</p>
                    </div>
                    <div className="flex items-center gap-3 ml-4">
                      <span className="text-xs text-slate-500">
                        Bobot {(weights[`w_${criteria.key}`] * 100).toFixed(0)}%
                      </span>
                      <div className="w-12 h-12 bg-slate-900 rounded-lg flex items-center justify-center">
                        <span className="text-xl font-bold text-white">
                          {scores[criteria.key]}
                        </span>
                      </div>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={scores[criteria.key]}
                    onChange={(e) => handleScoreChange(criteria.key, e.target.value)}
                    className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-slate-900"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-2">
                    <span>1</span>
                    <span>2</span>
                    <span>3</span>
                    <span>4</span>
                    <span>5</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Notes Section */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Catatan Evaluasi (Opsional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1000}
              rows={4}
              className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none transition-all"
              placeholder="Tambahkan catatan atau komentar..."
            />
            <div className="flex justify-end items-center mt-2">
              <span className="text-xs text-slate-400">
                {notes.length} / 1000
              </span>
            </div>
          </div>

          {/* Submit Button */}
          <div className="space-y-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-semibold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <PaperPlaneTilt size={20} weight="fill" />
                  <span>Simpan Penilaian</span>
                </>
              )}
            </button>
            
            <p className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
              <LockKey size={12} weight="bold" />
              <span>Penilaian tidak dapat diubah setelah disimpan</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
