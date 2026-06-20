import { Loader2 } from 'lucide-react'
import { useAuth } from './hooks/useAuth'
import AuthPage from './components/AuthPage'
import MainApp from './components/MainApp'

export default function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-violet-500" />
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  return <MainApp user={user} />
}
