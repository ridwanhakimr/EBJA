import { BookOpen, SignOut, User } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from '../contexts/ToastContext'

export default function Header({ profile }) {
  const { showToast } = useToast()

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      showToast('Berhasil keluar', 'success')
    } catch (error) {
      console.error('Logout error:', error)
      showToast('Gagal keluar', 'error')
    }
  }

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm z-20 relative shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
            <BookOpen size={24} weight="bold" className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 leading-tight">
              EBJA System
            </h1>
            <p className="text-[10px] text-slate-500 tracking-wide uppercase font-semibold">
              Evidence-Based Journal Assessor
            </p>
          </div>
        </div>

        {profile && (
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-xl border border-slate-200">
              <div className="w-8 h-8 bg-gradient-to-br from-slate-600 to-slate-700 rounded-lg flex items-center justify-center">
                <User size={18} weight="bold" className="text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">{profile.full_name}</p>
                <p className="text-xs text-slate-500">
                  {profile.role === 'admin' ? 'Administrator' : 'Evaluator'}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2.5 bg-slate-100 hover:bg-red-50 rounded-xl border border-slate-200 hover:border-red-200 transition-all text-slate-600 hover:text-red-600 group"
              title="Keluar"
            >
              <SignOut size={20} weight="bold" className="group-hover:scale-110 transition-transform" />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
