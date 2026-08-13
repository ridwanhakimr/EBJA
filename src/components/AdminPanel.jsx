import { useState, useEffect } from 'react'
import { Plus, CloudArrowUp, Trash, PencilSimple, FilePdf, Link, FolderOpen } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from '../contexts/ToastContext'
import { isValidUrl } from '../utils/helpers'

export default function AdminPanel({ profile }) {
  const [formData, setFormData] = useState({
    title: '',
    pdf_url: '',
    tech_evidence_url: '',
  })
  const [pdfFile, setPdfFile] = useState(null)
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const { showToast } = useToast()

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      console.log('Fetching projects...')
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })
      
      if (error) throw error
      console.log('Projects loaded:', data.length)
      setProjects(data || [])
    } catch (error) {
      console.error('Error fetching projects:', error)
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.type !== 'application/pdf') {
        showToast('Hanya file PDF yang diperbolehkan', 'error')
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast('Ukuran file maksimal 10MB', 'error')
        return
      }
      setPdfFile(file)
    }
  }

  const uploadPDF = async () => {
    if (!pdfFile) return null

    setUploading(true)
    try {
      const fileExt = pdfFile.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `${fileName}`

      console.log('Uploading PDF to:', filePath)
      
      const { data, error: uploadError } = await supabase.storage
        .from('project-pdfs')
        .upload(filePath, pdfFile)

      if (uploadError) {
        console.error('Upload error details:', uploadError)
        
        // Cek apakah bucket tidak ada
        if (uploadError.message?.includes('Bucket not found') || uploadError.statusCode === '404') {
          throw new Error('Bucket "project-pdfs" belum dibuat di Supabase Storage. Lihat SUPABASE_STORAGE_SETUP.md untuk panduan setup.')
        }
        
        // Cek apakah access denied (400 atau 403)
        if (uploadError.statusCode === '400' || uploadError.statusCode === '403' || 
            uploadError.message?.includes('Access denied') || uploadError.message?.includes('new row violates row-level security')) {
          throw new Error('Storage policies belum diset. Buka Supabase Dashboard → Storage → project-pdfs → Policies, lalu tambahkan policy untuk INSERT (authenticated users).')
        }
        
        throw uploadError
      }

      const { data: { publicUrl } } = supabase.storage
        .from('project-pdfs')
        .getPublicUrl(filePath)

      console.log('Upload success, public URL:', publicUrl)
      return publicUrl
    } catch (error) {
      console.error('Error uploading PDF:', error)
      showToast('Gagal upload PDF: ' + error.message, 'error')
      return null
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate tech URL
    if (!isValidUrl(formData.tech_evidence_url)) {
      showToast('URL Bukti Teknis tidak valid', 'error')
      return
    }

    // Validate pdf_url if provided and not uploading file
    if (formData.pdf_url && !pdfFile && !isValidUrl(formData.pdf_url)) {
      showToast('URL Draft Jurnal tidak valid', 'error')
      return
    }

    setLoading(true)

    try {
      let pdfUrl = formData.pdf_url.trim() || null

      // Upload PDF if file selected
      if (pdfFile) {
        const uploadedUrl = await uploadPDF()
        if (uploadedUrl) {
          pdfUrl = uploadedUrl
        } else {
          throw new Error('Upload PDF gagal')
        }
      }

      const projectData = {
        title: formData.title.trim(),
        pdf_url: pdfUrl,
        tech_evidence_url: formData.tech_evidence_url.trim(),
        created_by: profile.id,
      }

      if (editingId) {
        // Update existing project
        const { error } = await supabase
          .from('projects')
          .update(projectData)
          .eq('id', editingId)

        if (error) throw error
        showToast('Proyek berhasil diupdate', 'success')
      } else {
        // Insert new project
        const { error } = await supabase
          .from('projects')
          .insert([projectData])

        if (error) throw error
        showToast('Proyek berhasil didaftarkan', 'success')
      }

      // Reset form
      setFormData({
        title: '',
        pdf_url: '',
        tech_evidence_url: '',
      })
      setPdfFile(null)
      setEditingId(null)
      fetchProjects()
    } catch (error) {
      console.error('Error saving project:', error)
      showToast(error.message || 'Gagal menyimpan proyek', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (project) => {
    setFormData({
      title: project.title,
      pdf_url: project.pdf_url || '',
      tech_evidence_url: project.tech_evidence_url,
    })
    setEditingId(project.id)
    setPdfFile(null)
  }

  const handleDelete = async (id) => {
    if (!confirm('Yakin ingin menghapus proyek ini? Semua evaluasi terkait akan ikut terhapus.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', id)

      if (error) throw error
      showToast('Proyek berhasil dihapus', 'success')
      fetchProjects()
    } catch (error) {
      console.error('Error deleting project:', error)
      showToast(error.message || 'Gagal menghapus proyek', 'error')
    }
  }

  const cancelEdit = () => {
    setFormData({
      title: '',
      pdf_url: '',
      tech_evidence_url: '',
    })
    setPdfFile(null)
    setEditingId(null)
  }

  return (
    <div className="flex flex-col h-full gap-4 overflow-y-auto">
      {/* Form Section */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden shrink-0">
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Proyek' : 'Tambah Proyek Baru'}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Kelola proyek yang akan dievaluasi
          </p>
        </div>

        <div className="p-5">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Judul Proyek
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                placeholder="Sistem Klasifikasi Citra Berbasis Deep Learning"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Draft Jurnal (Opsional)
              </label>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    id="pdf-upload"
                  />
                  <label
                    htmlFor="pdf-upload"
                    className="flex-1 px-4 py-3 text-sm border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-lg cursor-pointer hover:bg-slate-50 transition-all flex items-center justify-center gap-2 group"
                  >
                    <CloudArrowUp size={20} className="text-slate-400 group-hover:text-blue-600" />
                    <span className="text-slate-600 group-hover:text-slate-900 font-medium">
                      {pdfFile ? pdfFile.name : 'Upload PDF (max 10MB)'}
                    </span>
                  </label>
                  {pdfFile && (
                    <button
                      type="button"
                      onClick={() => setPdfFile(null)}
                      className="px-4 py-3 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-all"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-2 bg-white text-slate-500">atau gunakan URL</span>
                  </div>
                </div>
                <input
                  type="url"
                  value={formData.pdf_url}
                  onChange={(e) => setFormData({ ...formData, pdf_url: e.target.value })}
                  disabled={!!pdfFile}
                  className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                  placeholder="https://drive.google.com/file/..."
                />
              </div>
            </div>

            <div className="border border-slate-300 rounded-lg p-4 bg-slate-50">
              <label className="block text-sm font-semibold text-slate-900 mb-2">
                Link Bukti Teknis
              </label>
              <p className="text-xs text-slate-600 mb-3">
                Repository GitHub atau demo aplikasi
              </p>
              <input
                type="url"
                required
                value={formData.tech_evidence_url}
                onChange={(e) => setFormData({ ...formData, tech_evidence_url: e.target.value })}
                className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white transition-all"
                placeholder="https://github.com/username/repository"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading || uploading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold py-3 px-5 rounded-lg transition-all flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Mengupload...</span>
                  </>
                ) : loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Plus size={20} weight="bold" />
                    <span>{editingId ? 'Update Proyek' : 'Tambah Proyek'}</span>
                  </>
                )}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition-all"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Projects List */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden shrink-0 flex flex-col" style={{ maxHeight: '400px' }}>
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 shrink-0">
          <h3 className="text-sm font-semibold text-slate-900">
            Daftar Proyek ({projects.length})
          </h3>
        </div>
        <div className="p-4 overflow-y-auto flex-1 bg-white">
          {projects.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-300 rounded-lg">
              <FolderOpen className="text-slate-300 mx-auto mb-3" size={40} />
              <p className="text-slate-600 text-sm font-medium">Belum ada proyek</p>
            </div>
          ) : (
            <div className="space-y-2">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="p-4 border border-slate-200 rounded-lg hover:border-slate-300 hover:shadow-sm transition-all bg-white"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-slate-900 mb-2 line-clamp-2">
                        {project.title}
                      </h4>
                      <div className="flex flex-wrap gap-2 text-xs">
                        {project.pdf_url && (
                          <a
                            href={project.pdf_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded font-medium transition-colors"
                          >
                            <FilePdf size={14} weight="bold" />
                            <span>PDF</span>
                          </a>
                        )}
                        <a
                          href={project.tech_evidence_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium transition-colors"
                        >
                          <Link size={14} weight="bold" />
                          <span>Repository</span>
                        </a>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => handleEdit(project)}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded transition-all"
                        title="Edit"
                      >
                        <PencilSimple size={18} weight="bold" />
                      </button>
                      <button
                        onClick={() => handleDelete(project.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded transition-all"
                        title="Hapus"
                      >
                        <Trash size={18} weight="bold" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
