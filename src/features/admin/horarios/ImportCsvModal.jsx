import { useMemo, useRef, useState } from 'react'
import { supabase } from '@lib/supabase'
import { toast } from '@lib/toast'
import { MASS_TYPES, DATED_TYPE_VALUES } from '@lib/scheduleFormat'
import { parseScheduleCsv, buildISODate } from '@lib/csvImport'

const MISSING_LABEL = { date: 'data', time: 'hora', local: 'local', type: 'tipo' }
const CELL_INPUT = { padding: '4px 6px', fontSize: 12, width: '100%' }

/**
 * Botão + modal de importação de CSV para o cadastro de Horários.
 * Props: onImported() — chamado após a importação para recarregar a lista.
 */
export default function ImportCsvModal({ onImported }) {
  const [open, setOpen] = useState(false)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [base, setBase] = useState([])          // linhas cruas do parser
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const [edits, setEdits] = useState({})         // { _line: { day_label, time_label, location, type, celebrant } }
  const [replaceMonth, setReplaceMonth] = useState(true)
  const [importing, setImporting] = useState(false)
  const inputRef = useRef(null)

  function reset() {
    setFileName(''); setError(''); setBase([]); setMonth(''); setYear('')
    setEdits({}); setReplaceMonth(true); setImporting(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  function close() { setOpen(false); reset() }

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setError('')
    try {
      const text = await file.text()
      const res = parseScheduleCsv(text)
      if (!res.ok) { setError(res.error); setBase([]); return }
      setBase(res.rows)
      setMonth(res.month ? String(res.month) : '')
      setYear(res.year ? String(res.year) : '')
      setEdits({})
    } catch (err) {
      setError('Não foi possível ler o arquivo: ' + (err?.message || String(err)))
    }
  }

  // Recalcula as linhas conforme mês/ano e edições feitas na tela.
  const rows = useMemo(() => {
    const m = Number(month), y = Number(year)
    return base.map((r) => {
      const e = edits[r._line] || {}
      const day_label = e.day_label !== undefined ? e.day_label : buildISODate(y, m, r.day)
      const time_label = e.time_label !== undefined ? e.time_label : r.time_label
      const location = e.location !== undefined ? e.location : r.location
      const type = e.type !== undefined ? e.type : r.type
      const celebrant = e.celebrant !== undefined ? e.celebrant : r.celebrant
      const missing = {
        date: !day_label,
        time: !time_label,
        local: !location,
        type: !type,
      }
      const valid = !missing.date && !missing.time && !missing.local && !missing.type
      return {
        ...r, day_label, time_label, location, type, celebrant, missing, valid,
        needsReview: valid && !r.typeConfident && e.type === undefined,
      }
    })
  }, [base, month, year, edits])

  const validRows = rows.filter((r) => r.valid)
  const invalidRows = rows.filter((r) => !r.valid)
  const reviewCount = rows.filter((r) => r.needsReview).length

  function setEdit(line, field, value) {
    setEdits((prev) => ({ ...prev, [line]: { ...prev[line], [field]: value } }))
  }

  async function handleImport() {
    if (!validRows.length) { toast.error('Nenhuma linha válida para importar.'); return }
    setImporting(true)
    try {
      // manual_order continua a partir do maior valor já existente.
      const { data: maxRow } = await supabase.from('mass_schedules')
        .select('manual_order').order('manual_order', { ascending: false }).limit(1)
      let order = (maxRow?.[0]?.manual_order ?? 0)

      const sorted = [...validRows].sort((a, b) =>
        (a.day_label + a.time_label).localeCompare(b.day_label + b.time_label))

      const records = sorted.map((r) => ({
        day_label: r.day_label,
        time_label: r.time_label,
        location: r.location,
        type: r.type,
        celebrant: r.celebrant || null,
        is_active: true,
        manual_order: ++order,
      }))

      // Substituir mês: apaga os eventos datados dentro do intervalo do mês.
      if (replaceMonth) {
        const m = Number(month), y = Number(year)
        const days = new Date(y, m, 0).getDate()
        const first = `${y}-${String(m).padStart(2, '0')}-01`
        const last = `${y}-${String(m).padStart(2, '0')}-${String(days).padStart(2, '0')}`
        const del = await supabase.from('mass_schedules').delete()
          .in('type', DATED_TYPE_VALUES).gte('day_label', first).lte('day_label', last)
        if (del.error) throw del.error
      }

      const { error: insErr } = await supabase.from('mass_schedules').insert(records)
      if (insErr) throw insErr

      toast.success(`${records.length} evento(s) importado(s) com sucesso.`)
      onImported?.()
      close()
    } catch (err) {
      toast.error('Erro ao importar: ' + (err?.message || String(err)))
    } finally {
      setImporting(false)
    }
  }

  if (!open) {
    return (
      <button className="btn btn-sm" onClick={() => setOpen(true)}
        style={{ background: 'var(--gold)', color: '#fff' }}>
        <i className="ti ti-file-spreadsheet"></i> Importar Calendário (Excel/CSV)
      </button>
    )
  }

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 980, width: '96%' }}>
        <div className="modal-header">
          <h3><i className="ti ti-file-spreadsheet" style={{ marginRight: 8, color: 'var(--gold-dark)' }}></i>Importar Calendário Paroquial (Excel/CSV)</h3>
          <button onClick={close} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}><i className="ti ti-x"></i></button>
        </div>

        <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {/* Instruções */}
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.6 }}>
            Colunas esperadas: <strong>&lt;Mês Ano&gt; DIA</strong>, <strong>HORA</strong>, <strong>COMUNIDADES</strong>,{' '}
            <strong>MISSA OU CELEBRAÇÃO</strong>, <strong>CELEBRANTE</strong>.<br />
            Só são importadas as linhas com <strong>data, hora, local e tipo</strong> preenchidos.<br />
            Salve o arquivo em UTF-8.
          </p>

          {/* Baixar modelo */}
          <a href="/modelo-calendario-paroquial.csv" download="modelo-calendario-paroquial.csv"
            className="btn btn-sm"
            style={{ background: 'var(--cream)', color: 'var(--teal-dark)', border: '1px solid var(--border)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
            <i className="ti ti-download"></i> Baixar modelo
          </a>

          {/* Seletor de arquivo */}
          <input ref={inputRef} type="file" accept=".csv,text/csv" onChange={handleFile}
            className="form-input" style={{ marginBottom: 12 }} />
          {fileName && <p style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 12 }}>Arquivo: {fileName}</p>}

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 12 }}>
              <i className="ti ti-alert-circle"></i>{error}
            </div>
          )}

          {base.length > 0 && (
            <>
              {/* Mês / ano */}
              <div className="form-row" style={{ marginBottom: 12 }}>
                <div className="form-group">
                  <label className="form-label">Mês (1-12)</label>
                  <input type="number" min="1" max="12" className="form-input" value={month} onChange={(e) => setMonth(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Ano</label>
                  <input type="number" min="2020" max="2100" className="form-input" value={year} onChange={(e) => setYear(e.target.value)} />
                </div>
              </div>
              {(!month || !year) && (
                <div className="alert alert-error" style={{ marginBottom: 12 }}>
                  <i className="ti ti-alert-circle"></i>Informe o mês e o ano (não foram detectados no cabeçalho).
                </div>
              )}

              {/* Resumo */}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12, fontSize: 13 }}>
                <span className="badge badge-green">{validRows.length} válida(s)</span>
                {invalidRows.length > 0 && <span className="badge badge-gray">{invalidRows.length} ignorada(s)</span>}
                {reviewCount > 0 && <span className="badge badge-gold">{reviewCount} a conferir</span>}
              </div>

              {reviewCount > 0 && (
                <div className="alert alert-error" style={{ marginBottom: 12 }}>
                  <i className="ti ti-alert-triangle"></i>
                  <span>{reviewCount} linha(s) tiveram o <strong>tipo corrigido automaticamente</strong> (possível erro de português). Confira o tipo destacado antes de publicar.</span>
                </div>
              )}

              {invalidRows.length > 0 && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                  <i className="ti ti-info-circle" style={{ marginRight: 4 }}></i>
                  As linhas ignoradas podem ser corrigidas abaixo — preencha data, hora, local e tipo para incluí-las.
                </p>
              )}

              {/* Prévia editável */}
              <div className="table-wrap" style={{ border: '1px solid var(--border)', borderRadius: 6 }}>
                <table className="table" style={{ fontSize: 13 }}>
                  <thead>
                    <tr>
                      <th style={{ minWidth: 150 }}>Data</th>
                      <th style={{ minWidth: 100 }}>Hora</th>
                      <th style={{ minWidth: 150 }}>Local</th>
                      <th style={{ minWidth: 150 }}>Tipo</th>
                      <th style={{ minWidth: 150 }}>Celebrante</th>
                      <th style={{ minWidth: 120 }}>Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r._line} style={{
                        background: r.needsReview ? 'var(--gold-xlight)' : !r.valid ? '#fdecec' : undefined,
                      }}>
                        <td>
                          <input type="date" className="form-input" style={CELL_INPUT}
                            value={r.day_label || ''} onChange={(e) => setEdit(r._line, 'day_label', e.target.value)} />
                        </td>
                        <td>
                          <input type="time" className="form-input" style={CELL_INPUT}
                            value={r.time_label || ''} onChange={(e) => setEdit(r._line, 'time_label', e.target.value)} />
                        </td>
                        <td>
                          <input type="text" className="form-input" style={CELL_INPUT} placeholder="Local"
                            value={r.location || ''} onChange={(e) => setEdit(r._line, 'location', e.target.value)} />
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <select className="form-select" style={{ ...CELL_INPUT, borderColor: r.needsReview ? 'var(--gold-dark)' : undefined }}
                              value={r.type || ''} onChange={(e) => setEdit(r._line, 'type', e.target.value)}>
                              <option value="">Selecione…</option>
                              {MASS_TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                            </select>
                            {r.needsReview && <i className="ti ti-alert-triangle" style={{ color: 'var(--gold-dark)' }} title={`Original: "${r.typeRaw}"`}></i>}
                          </div>
                        </td>
                        <td>
                          <input type="text" className="form-input" style={CELL_INPUT} placeholder="Celebrante"
                            value={r.celebrant || ''} onChange={(e) => setEdit(r._line, 'celebrant', e.target.value)} />
                        </td>
                        <td style={{ fontSize: 12 }}>
                          {r.valid
                            ? <span style={{ color: 'var(--teal-dark)', fontWeight: 700 }}>Importar</span>
                            : <span style={{ color: '#c0392b' }}>Falta {Object.keys(r.missing).filter((k) => r.missing[k]).map((k) => MISSING_LABEL[k]).join(', ')}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Opção substituir */}
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={replaceMonth} onChange={(e) => setReplaceMonth(e.target.checked)} style={{ width: 16, height: 16 }} />
                Substituir eventos deste mês (apaga os existentes de {String(month).padStart(2, '0')}/{year} antes de importar)
              </label>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn" onClick={close} style={{ background: 'var(--cream)', color: 'var(--text)' }}>Cancelar</button>
          <button className="btn btn-teal" onClick={handleImport}
            disabled={importing || !validRows.length || !month || !year}>
            {importing ? 'Importando...' : `Publicar ${validRows.length || ''}`}
          </button>
        </div>
      </div>
    </div>
  )
}
