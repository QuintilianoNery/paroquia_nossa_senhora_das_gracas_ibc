import CrudPage from '../CrudPage'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { formatMassDay, SCHEDULE_TYPES, DATED_TYPE_VALUES, TYPE_LABELS } from '@lib/scheduleFormat'
import ImportCsvModal from './ImportCsvModal'

const schema = z.object({
  day_label:    z.string().min(1, 'Informe a data / dia'),
  time_label:   z.string().min(1, 'Informe o horário'),
  location:     z.string().optional(),
  type:         z.enum(['missa', 'celebracao', 'batizado', 'crisma', 'casamento', 'office']).default('missa'),
  celebrant:    z.string().optional(),
  manual_order: z.coerce.number().default(0),
  is_active:    z.boolean().default(true),
})

function HorarioForm({ item, onSave, onCancel, saving }) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: item ?? { type: 'missa', is_active: true, manual_order: 0 }
  })

  // Todos os tipos do cadastro são datados (usam seletor de data + hora).
  const isDated = DATED_TYPE_VALUES.includes(watch('type'))

  return (
    <form onSubmit={handleSubmit(onSave)}>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">{isDated ? 'Data *' : 'Dia / Período *'}</label>
          {isDated ? (
            <input {...register('day_label')} type="date" className="form-input" />
          ) : (
            <input {...register('day_label')} className="form-input" placeholder="Ex: Domingo | Segunda a Sexta" />
          )}
          {errors.day_label && <p className="form-error">{errors.day_label.message}</p>}
        </div>
        <div className="form-group">
          <label className="form-label">{isDated ? 'Horário (hh:mm) *' : 'Horário(s) *'}</label>
          {isDated ? (
            <input {...register('time_label')} type="time" className="form-input" />
          ) : (
            <input {...register('time_label')} className="form-input" placeholder="Ex: 7h · 9h · 11h · 19h" />
          )}
          {errors.time_label && <p className="form-error">{errors.time_label.message}</p>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Local / Comunidade</label>
          <input {...register('location')} className="form-input" placeholder="Ex: Igreja Matriz | São José" />
        </div>
        <div className="form-group">
          <label className="form-label">Tipo</label>
          <select {...register('type')} className="form-select">
            {SCHEDULE_TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Celebrante</label>
          <input {...register('celebrant')} className="form-input" placeholder="Ex: Pe. Evaldo" />
        </div>
        <div className="form-group">
          <label className="form-label">Ordem</label>
          <input {...register('manual_order')} type="number" className="form-input" />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 28 }}>
          <input type="checkbox" id="is_active" {...register('is_active')} style={{ width: 18, height: 18 }} />
          <label htmlFor="is_active" style={{ fontWeight: 700, color: 'var(--text)' }}>Ativo</label>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        <button type="submit" className="btn btn-teal" disabled={saving}>
          {saving ? 'Salvando...' : item ? 'Salvar' : 'Adicionar'}
        </button>
        <button type="button" className="btn" onClick={onCancel} style={{ background: 'var(--cream)', color: 'var(--text)' }}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

const COLUMNS = [
  { key: 'type',       label: 'Tipo',       render: v => <span className="badge badge-teal">{TYPE_LABELS[v] ?? v}</span> },
  { key: 'day_label',  label: 'Dia',        render: v => formatMassDay(v, { withYear: true }) },
  { key: 'time_label', label: 'Horário' },
  { key: 'location',   label: 'Local' },
  { key: 'celebrant',  label: 'Celebrante', render: v => v || '—' },
  { key: 'is_active',  label: 'Status',     render: v => <span className={`badge ${v ? 'badge-green' : 'badge-gray'}`}>{v ? 'Ativo' : 'Inativo'}</span> },
]

export default function AdminHorarios() {
  return (
    <CrudPage
      table="mass_schedules"
      title="Horários"
      columns={COLUMNS}
      FormComponent={HorarioForm}
      orderBy="manual_order"
      canReorder
      headerExtra={({ refresh }) => <ImportCsvModal onImported={refresh} />}
    />
  )
}
