import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/**
 * Tipos de evento do cadastro de Horários.
 * `value` é o código gravado no banco; `label` é o rótulo exibido na tela.
 * Todos estes tipos usam data + hora (são eventos datados).
 */
export const MASS_TYPES = [
  { value: 'missa',      label: 'Missa' },
  { value: 'celebracao', label: 'Celebração' },
  { value: 'batizado',   label: 'Batizado' },
  { value: 'crisma',     label: 'Crisma' },
  { value: 'casamento',  label: 'Casamento' },
]

/** Códigos dos tipos datados (usam seletor de data + hora). */
export const DATED_TYPE_VALUES = MASS_TYPES.map((t) => t.value)

/**
 * Tipos disponíveis no seletor do cadastro de Horários.
 * Inclui "Atendimento" (código legado `office`), que usa dia/horário em texto
 * livre por ser recorrente (ex.: "Seg a Sex" · "8h às 11h30").
 */
export const SCHEDULE_TYPES = [
  ...MASS_TYPES,
  { value: 'office', label: 'Atendimento' },
]

/** Mapa código → rótulo, incluindo o tipo legado de Sacramento. */
export const TYPE_LABELS = {
  ...Object.fromEntries(SCHEDULE_TYPES.map((t) => [t.value, t.label])),
  sacrament: 'Sacramento',
}

/**
 * Converte uma string "yyyy-mm-dd" (valor de <input type="date">) em um Date
 * no fuso local — evita o deslocamento de dia causado por new Date('yyyy-mm-dd')
 * (que interpreta como UTC). Retorna null se não for uma data ISO válida.
 */
export function parseISODateLocal(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? '').trim())
  if (!m) return null
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Formata o `day_label` de uma missa para exibição.
 * - Se for uma data ISO (ex: "2026-07-13") → "Seg. 13/07" (ou "Seg. 13/07/2026").
 * - Caso contrário (texto livre legado como "Domingo") → retorna o próprio texto.
 */
export function formatMassDay(dayLabel, { withYear = false } = {}) {
  const date = parseISODateLocal(dayLabel)
  if (!date) return dayLabel ?? ''
  const weekday = format(date, 'EEEEEE', { locale: ptBR }) // "seg", "ter", ...
  const weekdayCap = weekday.charAt(0).toUpperCase() + weekday.slice(1)
  const dayMonth = format(date, withYear ? 'dd/MM/yyyy' : 'dd/MM')
  return `${weekdayCap}. ${dayMonth}`
}
