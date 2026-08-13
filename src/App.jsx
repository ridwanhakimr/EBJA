import { useState, useEffect } from 'react'
import { ToastProvider } from './contexts/ToastContext'
import { useAuth } from './hooks/useAuth'
import LoginScreen from './components/LoginScreen'
import Header from './components/Header'
import AdminPanel from './components/AdminPanel'
import ProjectList from './components/ProjectList'
import Leaderboard from './components/Leaderboard'
import ReviewForm from './components/ReviewForm'

function App() {
  const { profile, loading: authLoading } = useAuth()
  const [selectedProject, setSelectedProject] = useState(null)

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Memuat...</p>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <ToastProvider>
        <LoginScreen onLoginSuccess={() => {}} />
      </ToastProvider>
    )
  }

  return (
    <ToastProvider>
      <div className="h-screen flex flex-col overflow-hidden bg-slate-50">
        <Header profile={profile} />

        <main className="flex-1 overflow-hidden flex w-full">
          <div className="w-full h-full max-w-7xl mx-auto flex flex-col md:flex-row p-4 gap-4">
            {/* Left Panel: Admin or Evaluator Panel */}
            <section className="w-full md:w-5/12 h-full flex flex-col overflow-hidden">
              {profile.role === 'admin' ? (
                <AdminPanel profile={profile} />
              ) : (
                <ProjectList
                  profile={profile}
                  onSelectProject={(project) => setSelectedProject(project)}
                />
              )}
            </section>

            {/* Right Panel: Leaderboard or Review Form */}
            <section className="w-full md:w-7/12 h-full flex flex-col overflow-hidden bg-white rounded-2xl shadow-sm border border-slate-200">
              {selectedProject && profile.role === 'evaluator' ? (
                <ReviewForm
                  project={selectedProject}
                  profile={profile}
                  onClose={() => setSelectedProject(null)}
                />
              ) : (
                <Leaderboard />
              )}
            </section>
          </div>
        </main>
      </div>
    </ToastProvider>
  )
}

export default App
