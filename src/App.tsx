import { useState } from 'react'
import { useAuth } from './auth/AuthProvider'
import { useI18n } from './i18n/I18nProvider'
import Login from './pages/Login'
import Sidebar, { type Page } from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Invoices from './pages/Invoices'
import Suppliers from './pages/Suppliers'
import Reports from './pages/Reports'
import { LOGO } from './assets/logo'

export default function App(): React.JSX.Element {
  const { session, role, loading, signOut } = useAuth()
  const { t } = useI18n()
  const [page, setPage] = useState<Page>('dashboard')

  if (loading) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <img src={LOGO} alt="" className="h-24 w-24 drop-shadow-lg" />
        <div className="text-xl font-bold text-slate-700">{t('appTitle')}</div>
        <div className="text-slate-500">{t('loading')}</div>
      </div>
    )
  }

  if (!session) return <Login />

  if (!role) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <img src={LOGO} alt="" className="h-20 w-20" />
        <p className="max-w-md text-slate-700">{t('noAccess')}</p>
        <button
          onClick={signOut}
          className="rounded-md bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-800"
        >
          {t('signOut')}
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      <Sidebar page={page} onNavigate={setPage} />
      <main className="min-w-0 flex-1 overflow-auto">
        {page === 'dashboard' && <Dashboard />}
        {page === 'invoices' && <Invoices />}
        {page === 'suppliers' && <Suppliers />}
        {page === 'reports' && <Reports />}
      </main>
    </div>
  )
}