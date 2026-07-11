import { useEffect, useState } from 'react'
import { supabase } from '@lib/supabase'
import { formatMassDay, TYPE_LABELS } from '@lib/scheduleFormat'

const SACRAMENT_TYPES = ['celebracao', 'batizado', 'crisma', 'casamento', 'sacrament']

function SchedBlock({ title, icon, items, color = 'var(--teal)', showType = false }) {
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div style={{ background: color, color: '#fff', padding: '1.2rem 1.5rem', display: 'flex', alignItems: 'center', gap: 10 }}>
        <i className={`ti ${icon}`} style={{ fontSize: 20, color: 'var(--gold)' }} aria-hidden="true"></i>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>{title}</h3>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label={title}>
        <tbody>
          {items.map(s => {
            const sub = [showType ? TYPE_LABELS[s.type] : null, s.celebrant ? `Cel.: ${s.celebrant}` : null]
              .filter(Boolean).join(' · ')
            return (
              <tr key={s.id} style={{ borderBottom: '1px solid var(--border-light)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--teal-xlight)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                <td style={{ padding: '12px 20px', fontWeight: 700, color: 'var(--teal-dark)', width: '45%', fontSize: 14 }}>{formatMassDay(s.day_label, { withYear: true })}</td>
                <td style={{ padding: '12px 20px', color: 'var(--text-muted)', fontSize: 14 }}>
                  {s.time_label}{s.location ? ` · ${s.location}` : ''}
                  {sub && <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>{sub}</div>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function Horarios() {
  const [schedules, setSchedules] = useState([])
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    supabase.from('mass_schedules').select('*').eq('is_active', true).order('manual_order')
      .then(({ data }) => { if (data) setSchedules(data); setLoading(false) })
  }, [])

  const isMatriz = (loc) => !loc || /matriz/i.test(loc)

  const massMatriz     = schedules.filter(s => s.type === 'missa' && isMatriz(s.location))
  const massComunidade = schedules.filter(s => s.type === 'missa' && !isMatriz(s.location))
  const celebracoes    = schedules.filter(s => SACRAMENT_TYPES.includes(s.type))
  const atendimento    = schedules.filter(s => s.type === 'office')
  const isEmpty = !loading && schedules.length === 0

  return (
    <>
      <div className="page-hero">
        <p className="breadcrumb">Início / Horários</p>
        <h1>Horários de <span>Missas e Atendimento</span></h1>
      </div>

      <section style={{ background: '#fff', padding: '5rem 2rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          {loading && (
            <p style={{ textAlign: 'center', color: 'var(--text-light)', padding: '2rem' }}>
              <i className="ti ti-loader-2" style={{ fontSize: 20 }}></i>
            </p>
          )}

          {isEmpty && (
            <div className="alert alert-info" role="note">
              <i className="ti ti-info-circle" style={{ fontSize: 20, flexShrink: 0, marginTop: 1 }} aria-hidden="true"></i>
              <span>Nenhum horário cadastrado no momento. Entre em contato com a secretaria paroquial para mais informações.</span>
            </div>
          )}

          <div className="stack-mobile" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            {massMatriz.length > 0 && (
              <SchedBlock
                title="Missas — Igreja Matriz"
                icon="ti-building-church"
                items={massMatriz}
              />
            )}
            {massComunidade.length > 0 && (
              <SchedBlock
                title="Missas — Comunidades"
                icon="ti-calendar-event"
                items={massComunidade}
              />
            )}
            {celebracoes.length > 0 && (
              <SchedBlock
                title="Celebrações e Sacramentos"
                icon="ti-heart"
                items={celebracoes}
                color="var(--teal-dark)"
                showType
              />
            )}
            {atendimento.length > 0 && (
              <SchedBlock
                title="Atendimento Paroquial"
                icon="ti-clock"
                items={atendimento}
                color="#4a6170"
              />
            )}
          </div>

          {/* Aviso */}
          <div className="alert alert-info" style={{ marginTop: 24 }} role="note">
            <i className="ti ti-info-circle" style={{ fontSize: 20, flexShrink: 0, marginTop: 1 }} aria-hidden="true"></i>
            <span>
              Os horários podem ser alterados em datas festivas e feriados. Acompanhe os avisos nas redes sociais da paróquia ou entre em contato com a secretaria.{' '}
              <strong>Em caso de falecimento</strong>, favor ligar para o número da paróquia.
            </span>
          </div>
        </div>
        <style>{`@media(max-width:760px){section > div > div:first-child{grid-template-columns:1fr!important}}`}</style>
      </section>
    </>
  )
}
