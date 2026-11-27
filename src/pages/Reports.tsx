import { useEffect, useState } from 'react'
import { todayISO } from '../lib/format'
import { fetchJournal, fetchLedger, fetchPayments } from '../lib/reportData'
import { agingReportHtml, journalHtml } from '../lib/pdfReports'
import { downloadBlob, printHtml } from '../lib/download'
import { PRESETS, presetRange, type PresetKey } from '../lib/periods'
import {
  EMPTY_COMPANY,
  companyHeaderText,
  fetchCompany,
  loadExportLang,
  saveExportLang,
  type Company
} from '../lib/settings'
import { useI18n } from '../i18n/I18nProvider'
import { LANGUAGES, translations, type Dictionary, type Lang } from '../i18n/translations'

type Busy = 'excel' | 'aging' | 'journal' | null
type Msg = { kind: 'ok' | 'error' | 'info'; text: string }

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const inputCls =
  'rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500'

export default function Reports(): React.JSX.Element {
  const { t, lang } = useI18n()
  const [from, setFrom] = useState(() => presetRange('thisYear')[0])
  const [to, setTo] = useState(() => presetRange('thisYear')[1])
  const [company, setCompany] = useState<Company>(EMPTY_COMPANY)
  const [exportLang, setExportLang] = useState<Lang>(() => loadExportLang(lang))
  const [busy, setBusy] = useState<Busy>(null)
  const [message, setMessage] = useState<Msg | null>(null)

  useEffect(() => {
    fetchCompany()
      .then(setCompany)
      .catch(() => undefined)
  }, [])

  // The exported files use the EXPORT language, not the language of the screen
  const exportT = (key: keyof Dictionary): string => translations[exportLang][key]
  const exportLocale = LANGUAGES.find((l) => l.code === exportLang)!.locale

  function changeExportLang(code: Lang): void {
    setExportLang(code)
    saveExportLang(code)
  }

  function applyPreset(key: PresetKey): void {
    const [f, tt] = presetRange(key)
    setFrom(f)
    setTo(tt)
  }

  async function run(
    kind: Exclude<Busy, null>,
    job: () => Promise<void>,
    checkRange = true
  ): Promise<void> {
    setMessage(null)
    if (checkRange && from && to && from > to) {
      setMessage({ kind: 'error', text: t('errDateRange') })
      return
    }
    setBusy(kind)
    try {
      await job()
    } catch (e) {
      setMessage({
        kind: 'error',
        text: `${t('exportFailed')}: ${e instanceof Error ? e.message : String(e)}`
      })
    } finally {
      setBusy(null)
    }
  }

  const exportExcel = (): Promise<void> =>
    run('excel', async () => {
      const rows = await fetchLedger({ from, to })
      if (rows.length === 0) return setMessage({ kind: 'info', text: t('nothingToExport') })
      const payments = await fetchPayments(new Set(rows.map((r) => r.id)))
      const { buildLegacyWorkbook } = await import('../lib/excelExport') // loaded only when needed
      const data = await buildLegacyWorkbook(rows, payments, { from, to }, exportLang)
      downloadBlob(data, `PASSIVE ANGLAIS ${todayISO()}.xlsx`, XLSX_MIME)
      setMessage({ kind: 'ok', text: t('exportDone') })
    })

  const exportAging = (): Promise<void> =>
    run(
      'aging',
      async () => {
        const rows = await fetchLedger({ onlyOpen: true })
        if (rows.length === 0) return setMessage({ kind: 'info', text: t('noOpenDocs') })
        printHtml(
          agingReportHtml({
            rows,
            company: companyHeaderText(company, exportT('taxId')),
            t: exportT,
            locale: exportLocale,
            lang: exportLang
          })
        )
        setMessage({ kind: 'info', text: t('printHint') })
      },
      false
    )

  const exportJournal = (): Promise<void> =>
    run('journal', async () => {
      const payments = await fetchJournal(from, to)
      if (payments.length === 0) return setMessage({ kind: 'info', text: t('nothingToExport') })
      printHtml(
        journalHtml({
          payments,
          from,
          to,
          company: companyHeaderText(company, exportT('taxId')),
          t: exportT,
          locale: exportLocale,
          lang: exportLang
        })
      )
      setMessage({ kind: 'info', text: t('printHint') })
    })

  const card = (
    title: string,
    description: string,
    button: string,
    kind: Exclude<Busy, null>,
    onClick: () => Promise<void>,
    color: string
  ): React.JSX.Element => (
    <div className="flex flex-col rounded-xl bg-white p-5 shadow">
      <h3 className="mb-2 text-lg font-bold text-slate-800">{title}</h3>
      <p className="mb-4 flex-1 text-sm text-slate-600">{description}</p>
      <button
        onClick={onClick}
        disabled={busy !== null}
        className={`rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${color}`}
      >
        {busy === kind ? t('generating') : button}
      </button>
    </div>
  )

  const msgStyle: Record<Msg['kind'], string> = {
    ok: 'bg-green-50 text-green-800',
    error: 'bg-red-50 text-red-700',
    info: 'bg-amber-50 text-amber-800'
  }

  const headerPreview = companyHeaderText(company, t('taxId'))

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <h2 className="mb-4 text-2xl font-bold text-slate-800">{t('reportsTitle')}</h2>

      <div className="mb-6 space-y-4 rounded-xl bg-white p-5 shadow">
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">{t('companyFromSettings')}</span>
          <p className="whitespace-pre-line text-sm text-slate-600">{headerPreview || t('noCompanyYet')}</p>
        </div>

        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">{t('exportLanguage')}</span>
          <div className="inline-flex overflow-hidden rounded-md border border-slate-300 bg-white text-sm">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                onClick={() => changeExportLang(l.code)}
                className={`px-4 py-2 ${
                  exportLang === l.code ? 'bg-slate-700 text-white' : 'hover:bg-slate-50'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-500">{t('exportLanguageHint')}</p>
        </div>

        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">{t('period')}</span>
          <div className="flex flex-wrap items-center gap-3">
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
        </div>
      </div>

      {message && (
        <p className={`mb-4 rounded p-3 text-sm ${msgStyle[message.kind]}`}>{message.text}</p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {card(t('exportExcelTitle'), t('exportExcelDesc'), t('exportExcelBtn'), 'excel', exportExcel, 'bg-green-600 hover:bg-green-700')}
        {card(t('agingTitle'), t('agingDesc'), t('exportPdfBtn'), 'aging', exportAging, 'bg-blue-600 hover:bg-blue-700')}
        {card(t('journalTitle'), t('journalDesc'), t('exportPdfBtn'), 'journal', exportJournal, 'bg-blue-600 hover:bg-blue-700')}
      </div>
    </div>
  )
}