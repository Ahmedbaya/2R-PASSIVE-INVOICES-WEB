import { useAuth } from '../auth/AuthProvider'
import { useI18n } from '../i18n/I18nProvider'
import LanguageSwitcher from '../i18n/LanguageSwitcher'
import type { Dictionary } from '../i18n/translations'
import { LOGO } from '../assets/logo'

export type Page = 'dashboard' | 'invoices' | 'suppliers' | 'reports'

const ITEMS: { page: Page; label: keyof Dictionary }[] = [
  { page: 'dashboard', label: 'dashboard' },
  { page: 'invoices', label: 'invoices' },
  { page: 'suppliers', label: 'suppliers' },
  { page: 'reports', label: 'reports' }
]

interface Props {
  page: Page
  onNavigate: (page: Page) => void
}

export default function Sidebar({ page, onNavigate }: Props): React.JSX.Element {
  const { t } = useI18n()
  const { session, role, signOut } = useAuth()
  const email = session?.user.email ?? ''

  return (
    <>
      {/* Phones and small windows: a compact top bar */}
      <header className="flex items-center gap-2 bg-slate-800 px-3 py-2 text-white md:hidden">
        <img src={LOGO} alt="" className="h-8 w-8 shrink-0" />
        <select
          value={page}
          onChange={(e) => onNavigate(e.target.value as Page)}
          className="min-w-0 flex-1 rounded bg-slate-600 px-2 py-1 text-sm text-white"
        >
          {ITEMS.map((i) => (
            <option key={i.page} value={i.page}>
              {t(i.label)}
            </option>
          ))}
        </select>
        <LanguageSwitcher />
        <button onClick={signOut} className="rounded bg-slate-600 px-2 py-1 text-sm hover:bg-slate-500">
          {t('signOut')}
        </button>
      </header>

      {/* Larger screens: the side menu */}
      <aside className="hidden w-56 shrink-0 flex-col bg-slate-800 text-white md:flex">
        <div className="flex items-center gap-3 px-4 py-5">
          <img src={LOGO} alt="" className="h-10 w-10 shrink-0 rounded-md bg-white p-1" />
          <span className="text-base font-bold leading-tight">{t('appTitle')}</span>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {ITEMS.map((item) => (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              className={`block w-full rounded-md px-3 py-2 text-left text-sm ${
                page === item.page ? 'bg-slate-600 font-semibold' : 'hover:bg-slate-700'
              }`}
            >
              {t(item.label)}
            </button>
          ))}
        </nav>
        <div className="space-y-3 p-4">
          <div className="rounded bg-slate-700 px-2 py-1 text-center text-xs text-slate-200">
            👁 {t('readOnlyVersion')}
          </div>
          <div className="truncate text-xs text-slate-300" title={email}>
            {email}
            {role && <span className="ml-2 rounded bg-slate-600 px-1.5 py-0.5 uppercase">{role}</span>}
          </div>
          <LanguageSwitcher />
          <button
            onClick={signOut}
            className="w-full rounded-md bg-slate-600 px-3 py-1.5 text-sm hover:bg-slate-500"
          >
            {t('signOut')}
          </button>
        </div>
      </aside>
    </>
  )
}