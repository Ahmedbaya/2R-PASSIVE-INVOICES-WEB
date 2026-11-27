import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { CURRENCIES, formatDate, formatMoney, type Currency } from '../lib/format'
import type { LedgerRow, SupplierRow } from '../lib/types'
import { useI18n } from '../i18n/I18nProvider'
import type { Dictionary } from '../i18n/translations'
import StatusBadge from './StatusBadge'

interface Props {
  supplier: SupplierRow
  detailOpen: boolean // an invoice window is open on top: Escape must close that one first
  onClose: () => void
  onOpenInvoice: (id: string) => void
}

export default function SupplierStatementDrawer({
  supplier,
  detailOpen,
  onClose,
  onOpenInvoice
}: Props): React.JSX.Element {
  const { t, locale } = useI18n()
  const [rows, setRows] = useState<LedgerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('purchase_invoices_ledger')
      .select('*')
      .eq('supplier_id', supplier.id)
      .neq('status', 'VOID')
      .order('invoice_date', { ascending: false })
      .range(0, 999)
      .then(({ data, error: err }) => {
        if (cancelled) return
        if (err) setError(err.message)
        else setRows((data ?? []) as LedgerRow[])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [supplier.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !detailOpen) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [detailOpen, onClose])

  const totals = useMemo(() => {
    const acc: Record<Currency, { invoiced: number; paid: number; remaining: number; count: number }> = {
      TND: { invoiced: 0, paid: 0, remaining: 0, count: 0 },
      EUR: { invoiced: 0, paid: 0, remaining: 0, count: 0 },
      USD: { invoiced: 0, paid: 0, remaining: 0, count: 0 }
    }
    for (const r of rows) {
      const a = acc[r.currency]
      a.invoiced += Number(r.invoice_amount)
      a.paid += Number(r.total_paid)
      a.remaining += Number(r.remaining_amount)
      a.count++
    }
    return acc
  }, [rows])

  const contact = [supplier.contact_name, supplier.phone, supplier.email].filter(Boolean).join(' · ')

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative flex h-full w-[44rem] max-w-full flex-col bg-white shadow-xl">
        <div className="flex items-start justify-between border-b px-6 py-4">
          <div>
            <p className="text-xs uppercase text-slate-500">{t('supplierStatement')}</p>
            <h3 className="text-lg font-bold text-slate-800">{supplier.name}</h3>
            <p className="text-sm text-slate-500">
              <span className="font-mono">{supplier.supplier_code}</span>
              {supplier.tax_id && ` · ${t('taxId')}: ${supplier.tax_id}`}
            </p>
            {contact && <p className="text-sm text-slate-500">{contact}</p>}
            {supplier.address && <p className="text-sm text-slate-500">{supplier.address}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label={t('close')}
            className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-auto px-6 py-4">
          {loading && <p className="text-slate-500">{t('loading')}</p>}
          {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

          {!loading && !error && (
            <>
              <div>
                <h4 className="mb-2 text-sm font-bold uppercase text-slate-600">{t('totalsByCurrency')}</h4>
                <div className="space-y-2">
                  {CURRENCIES.filter((c) => totals[c].count > 0).map((c) => (
                    <div key={c} className="grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-3 text-sm">
                      <div className="font-bold">
                        {c} <span className="text-xs font-normal text-slate-500">({totals[c].count})</span>
                      </div>
                      <div>
                        <div className="text-xs uppercase text-slate-500">{t('totalInvoiced')}</div>
                        {formatMoney(totals[c].invoiced, c, locale)}
                      </div>
                      <div>
                        <div className="text-xs uppercase text-slate-500">{t('totalPaid')}</div>
                        {formatMoney(totals[c].paid, c, locale)}
                      </div>
                      <div>
                        <div className="text-xs uppercase text-slate-500">{t('colRemaining')}</div>
                        <span className={totals[c].remaining > 0 ? 'font-bold text-red-600' : ''}>
                          {formatMoney(totals[c].remaining, c, locale)}
                        </span>
                      </div>
                    </div>
                  ))}
                  {rows.length === 0 && <p className="text-sm text-slate-500">{t('noInvoices')}</p>}
                </div>
              </div>

              {rows.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2">{t('colInvoiceDate')}</th>
                        <th className="py-2">{t('colNumber')}</th>
                        <th className="py-2">{t('colType')}</th>
                        <th className="py-2">{t('colDueDate')}</th>
                        <th className="py-2 text-right">{t('colAmount')}</th>
                        <th className="py-2 text-right">{t('colRemaining')}</th>
                        <th className="py-2">{t('colStatus')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => {
                        const rem = Number(r.remaining_amount)
                        return (
                          <tr
                            key={r.id}
                            onClick={() => onOpenInvoice(r.id)}
                            className="cursor-pointer border-t hover:bg-blue-50"
                          >
                            <td className="whitespace-nowrap py-2">{formatDate(r.invoice_date)}</td>
                            <td className="py-2">{r.invoice_number}</td>
                            <td className="py-2 text-xs">{t(`type_${r.doc_type}` as keyof Dictionary)}</td>
                            <td className="whitespace-nowrap py-2">{formatDate(r.due_date)}</td>
                            <td className="whitespace-nowrap py-2 text-right">
                              {formatMoney(r.invoice_amount, r.currency, locale)}
                            </td>
                            <td
                              className={`whitespace-nowrap py-2 text-right ${
                                rem > 0 ? 'font-bold text-red-600' : 'text-slate-400'
                              }`}
                            >
                              {formatMoney(rem, r.currency, locale)}
                            </td>
                            <td className="py-2">
                              <StatusBadge status={r.status} />
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}