// SAW (Simple Additive Weighting) Calculation
export function calculateSAW(scores, weights) {
  const { relevansi, kualitas, inovasi, data, analisis } = scores
  const { w_relevansi, w_kualitas, w_inovasi, w_data, w_analisis } = weights
  
  const total = (
    (relevansi * w_relevansi) +
    (kualitas * w_kualitas) +
    (inovasi * w_inovasi) +
    (data * w_data) +
    (analisis * w_analisis)
  )
  
  return parseFloat(total.toFixed(2))
}

// Get category label based on average SAW score (PRD §3.2)
export function getCategoryLabel(avgScore) {
  if (avgScore === null || avgScore === undefined) return null
  
  if (avgScore >= 4.00) return 'Sangat Direkomendasikan'
  if (avgScore >= 3.50) return 'Direkomendasikan'
  if (avgScore >= 3.00) return 'Cukup'
  return 'Kurang Direkomendasikan'
}

// Get category color classes
export function getCategoryColor(avgScore) {
  if (avgScore === null || avgScore === undefined) return 'text-slate-400'
  
  if (avgScore >= 4.00) return 'text-emerald-600 bg-emerald-50 border-emerald-200'
  if (avgScore >= 3.50) return 'text-blue-600 bg-blue-50 border-blue-200'
  if (avgScore >= 3.00) return 'text-amber-600 bg-amber-50 border-amber-200'
  return 'text-red-600 bg-red-50 border-red-200'
}

// Validate checklist (all 3 must be checked for passed = true)
export function validateChecklist(checklist) {
  return checklist.dataset && checklist.architecture && checklist.executable
}

// Format timestamp to readable date
export function formatDate(timestamp) {
  if (!timestamp) return ''
  
  const date = new Date(timestamp)
  return new Intl.DateTimeFormat('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

// Format timestamp to relative time (e.g., "2 jam yang lalu")
export function formatRelativeTime(timestamp) {
  if (!timestamp) return ''
  
  const date = new Date(timestamp)
  const now = new Date()
  const diffInSeconds = Math.floor((now - date) / 1000)
  
  if (diffInSeconds < 60) return 'Baru saja'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} menit yang lalu`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} jam yang lalu`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} hari yang lalu`
  
  return formatDate(timestamp)
}

// Validate URL format
export function isValidUrl(string) {
  try {
    const url = new URL(string)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch (_) {
    return false
  }
}

// Default criteria weights (PRD default: 30/25/20/15/10)
export const DEFAULT_WEIGHTS = {
  w_relevansi: 0.30,
  w_kualitas: 0.25,
  w_inovasi: 0.20,
  w_data: 0.15,
  w_analisis: 0.10,
}

// Criteria labels
export const CRITERIA_LABELS = {
  relevansi: 'Relevansi',
  kualitas: 'Kualitas Proyek & Metode',
  inovasi: 'Inovasi',
  data: 'Kelengkapan Data',
  analisis: 'Kemudahan Analisis',
}
