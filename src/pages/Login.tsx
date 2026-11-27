import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { useI18n } from '../i18n/I18nProvider'
import LanguageSwitcher from '../i18n/LanguageSwitcher'
import { LOGO } from '../assets/logo'

const inputCls =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500'

export default function Login(): React.JSX.Element {
  const { t } = useI18n()
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent): Promise<void> {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const err = await signIn(email.trim(), password)
    if (err) {
      setError(/invalid login credentials/i.test(err) ? t('loginFailed') : err)
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-slate-100 p-4">
      <form onSubmit={onSubmit} className="w-96 max-w-full rounded-xl bg-white p-8 shadow-lg">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <img src={LOGO} alt="" className="h-20 w-20" />
          <h1 className="text-xl font-bold text-slate-800">{t('appTitle')}</h1>
          <p className="text-xs text-slate-500">{t('readOnlyVersion')}</p>
        </div>

        <label className="mb-1 block text-sm font-medium text-slate-700">{t('email')}</label>
        <input
          type="email"
          required
          autoFocus
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${inputCls} mb-4`}
        />

        <label className="mb-1 block text-sm font-medium text-slate-700">{t('password')}</label>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`${inputCls} mb-4`}
        />

        {error && <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-blue-600 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {busy ? t('signingIn') : t('signIn')}
        </button>
      </form>
      <LanguageSwitcher />
    </div>
  )
}