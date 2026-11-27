import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { CURRENCIES, formatMoney, type Currency } from '../lib/format'
import { PRESETS, presetRange, type PresetKey } from '../lib/periods'
import { fetchCompany } from '../lib/settings'
import { useI18n } from '../i18n/I18nProvider'
import { LOGO } from '../assets/logo'

interface Kpi {
  currency: Currency
  total_invoiced: number
  total_paid: number
  remaining_to_pay: number
  invoice_count: number
}

interface Alert {
  currency: Currency
  overdue_count: number
  overdue_amount: number
  due_7d_count: number
  due_7d_amount: number
}

const inputCls =
  'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-blue-500'

export default function Dashboard(): React.JSX.Element {
  const { t, locale } = useI18n()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [kpis, setKpis] = useState<Kpi[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [companyName, setCompanyName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [k, a] = await Promise.all([
      supabase.rpc('dashboard_kpis', { p_from: from || null, p_to: to || null }),
      supabase.rpc('payables_alerts')
    ])
    if (k.error || a.error) {
      setError((k.error ?? a.error)!.message)
    } else {
      setError(null)
      setKpis(k.data as Kpi[])
      setAlerts(a.data as Alert[])
    }
    setLoading(false)
  }, [from, to])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    fetchCompany()
      .then((c) => setCompanyName(c.name))
      .catch(() => undefined)
  }, [])

  // Live refresh when someone changes invoices or payments (for example in the desktop app)
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  }, [load])

  useEffect(() => {
    const channel = supabase.channel(`dashboard-${crypto.randomUUID()}`)
    for (const table of ['purchase_invoices', 'invoice_payments']) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        void loadRef.current()
      })
    }
    channel.subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [])

  function applyPreset(key: PresetKey): void {
    const [f, tt] = presetRange(key)
    setFrom(f)
    setTo(tt)
  }

  const byCurrency = <T extends { currency: Currency }>(rows: T[], c: Currency): T | undefined =>
    rows.find((r) => r.currency === c)

  const hasAlerts = alerts.some((a) => a.overdue_count > 0 || a.due_7d_count > 0)

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src={LOGO} alt="" className="h-14 w-14" />
          <div>
            <h2 className="text-2xl font-bold text-slate-800">{t('dashboard')}</h2>
            <p className="text-sm text-slate-500">{companyName || t('appTitle')}</p>
          </div>
        </div>
        <button
          onClick={() => void load()}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
        >
          {t('refresh')}
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-white p-3 shadow">
        <span className="text-sm font-medium text-slate-700">{t('period')}</span>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          {t('dateFrom')}
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          {t('dateTo')}
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} />
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => applyPreset(p.key)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              {t(p.label)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">
          {t('loadError')}: {error}
        </p>
      )}

      {!error && !loading && (
        <div
          className={`mb-6 rounded-lg border p-4 ${
            hasAlerts ? 'border-red-300 bg-red-50' : 'border-green-300 bg-green-50'
          }`}
        >
          {hasAlerts ? (
            <div className="space-y-1 text-sm">
              {CURRENCIES.map((c) => {
                const a = byCurrency(alerts, c)
                if (!a || (a.overdue_count === 0 && a.due_7d_count === 0)) return null
                return (
                  <div key={c} className="flex flex-wrap gap-x-6">
                    <span className="w-10 font-bold">{c}</span>
                    <span className="text-red-700">
                      {t('overdue')}: {a.overdue_count} ({formatMoney(a.overdue_amount, c, locale)})
                    </span>
                    <span className="text-amber-700">
                      {t('dueIn7Days')}: {a.due_7d_count} ({formatMoney(a.due_7d_amount, c, locale)})
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-green-800">{t('noAlerts')}</p>
          )}
        </div>
      )}

      {/* Three independent currency summaries: currencies are never added together */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {CURRENCIES.map((c) => {
          const k = byCurrency(kpis, c)
          const remaining = Number(k?.remaining_to_pay ?? 0)
          return (
            <div key={c} className="rounded-xl bg-white p-5 shadow">
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="text-lg font-bold text-slate-800">{c}</h3>
                <span className="text-xs text-slate-500">
                  {t('documents')}: {k?.invoice_count ?? 0}
                </span>
              </div>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('totalInvoiced')}</dt>
                  <dd className="font-semibold">{formatMoney(k?.total_invoiced ?? 0, c, locale)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('totalPaid')}</dt>
                  <dd className="font-semibold">{formatMoney(k?.total_paid ?? 0, c, locale)}</dd>
                </div>
                <div className="flex justify-between gap-2 border-t pt-2">
                  <dt className="text-slate-500">{t('remainingToPay')}</dt>
                  <dd className={remaining > 0 ? 'font-bold text-red-600' : 'font-semibold'}>
                    {formatMoney(remaining, c, locale)}
                  </dd>
                </div>
              </dl>
            </div>
          )
        })}
      </div>
    </div>
  )
}