import Papa from 'papaparse'
import { DATED_TYPE_VALUES } from './scheduleFormat'

/**
 * Importação de CSV para o cadastro de Horários.
 *
 * Colunas esperadas na planilha (nomes flexíveis):
 *   "<MÊS ANO> DIA"        → dia do mês (o mês/ano vem do próprio cabeçalho)
 *   "HORA"                 → hora do evento (normalizada para HH:mm)
 *   "COMUNIDADES"          → local / comunidade
 *   "MISSA OU CELEBRAÇÃO"  → tipo (mapeado para missa/celebracao/batizado/crisma/casamento)
 *   "CELEBRANTE"           → celebrante
 *   "ATENDIMENTO PAROQUIAL"→ ignorada
 *
 * Regra: só é importável a linha que tiver DATA, HORA, LOCAL e TIPO preenchidos.
 */

const MONTHS = [
  'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

/** Palavras-chave por tipo (para correspondência por conteúdo). */
const TYPE_KEYWORDS = [
  { type: 'missa',      keys: ['missa'] },
  { type: 'celebracao', keys: ['celebracao', 'celebra'] },
  { type: 'batizado',   keys: ['batizado', 'batismo', 'batiz'] },
  { type: 'crisma',     keys: ['crisma'] },
  { type: 'casamento',  keys: ['casamento', 'matrimonio'] },
]

function stripAccents(s) {
  return String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '')
}

/** minúsculo, sem acento, só letras/números separados por espaço. */
export function norm(s) {
  return stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

/** Distância de Levenshtein (para achar o tipo mais próximo em caso de erro de digitação). */
function levenshtein(a, b) {
  const m = a.length
  const n = b.length
  if (!m) return n
  if (!n) return m
  const dp = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(
        dp[j] + 1,
        dp[j - 1] + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      prev = tmp
    }
  }
  return dp[n]
}

/**
 * Normaliza o texto da coluna de tipo.
 * Retorna { type, confident }:
 *   - confident=true  → correspondência clara por palavra-chave.
 *   - confident=false → melhor palpite (erro de português) — precisa de conferência.
 *   - type=null       → vazio.
 */
export function normalizeType(raw) {
  const n = norm(raw)
  if (!n) return { type: null, confident: false }

  for (const { type, keys } of TYPE_KEYWORDS) {
    if (keys.some((k) => n.includes(k))) return { type, confident: true }
  }

  // Sem correspondência direta: escolhe o tipo mais próximo por Levenshtein.
  let best = DATED_TYPE_VALUES[0]
  let bestDist = Infinity
  for (const { type, keys } of TYPE_KEYWORDS) {
    for (const k of keys) {
      const d = levenshtein(n, k)
      if (d < bestDist) { bestDist = d; best = type }
    }
  }
  return { type: best, confident: false }
}

/** "19h30" | "7h" | "07:00" | "7:5" → "HH:mm" (ou null se inválida). */
export function normalizeTime(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return null
  const m = s.match(/(\d{1,2})\s*[:h.]?\s*(\d{1,2})?/i)
  if (!m) return null
  const h = parseInt(m[1], 10)
  const min = m[2] != null ? parseInt(m[2], 10) : 0
  if (Number.isNaN(h) || h > 23 || Number.isNaN(min) || min > 59) return null
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** "JULHO 2026 DIA" → { month: 7, year: 2026 } (campos podem vir null). */
export function parseMonthYearFromHeader(headerText) {
  const n = norm(headerText)
  let month = null
  for (let i = 0; i < MONTHS.length; i++) {
    if (n.includes(MONTHS[i])) { month = i + 1; break }
  }
  const ym = n.match(/(20\d{2})/)
  const year = ym ? parseInt(ym[1], 10) : null
  return { month, year }
}

/** Monta "yyyy-mm-dd" validando o dia dentro do mês; null se inválido. */
export function buildISODate(year, month, day) {
  if (!year || !month || !day) return null
  const d = new Date(year, month - 1, day)
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function hasMonth(n) {
  return MONTHS.some((mo) => n.includes(mo))
}

/** Classifica cada coluna do cabeçalho pelo seu texto. Retorna índices (-1 = ausente). */
function classifyColumns(headerCells) {
  const map = { day: -1, hora: -1, local: -1, tipo: -1, celebrante: -1 }
  headerCells.forEach((cell, idx) => {
    const n = norm(cell)
    if (!n) return
    if (map.celebrante < 0 && n.includes('celebrante')) { map.celebrante = idx; return }
    if (map.hora < 0 && n.includes('hora')) { map.hora = idx; return }
    if (map.local < 0 && (n.includes('comunidad') || n.includes('local'))) { map.local = idx; return }
    if (map.tipo < 0 && (n.includes('celebracao') || n.includes('missa'))) { map.tipo = idx; return }
    if (map.day < 0 && (hasMonth(n) || n === 'dia' || n.endsWith(' dia'))) { map.day = idx; return }
  })
  return map
}

/**
 * Faz o parsing do texto CSV e devolve as linhas prontas para revisão/importação.
 * Retorna { ok, error?, month, year, rows[] }.
 * Cada linha: { day, day_label, time_label, location, type, typeConfident, typeRaw,
 *               celebrant, valid, needsReview, missing:{date,time,local,type} }
 */
export function parseScheduleCsv(text) {
  const parsed = Papa.parse(String(text ?? '').trim(), { skipEmptyLines: 'greedy' })
  const grid = parsed.data
  if (!Array.isArray(grid) || grid.length === 0) {
    return { ok: false, error: 'Arquivo vazio ou ilegível.' }
  }

  // Localiza a linha de cabeçalho (a que tem DIA, HORA e TIPO).
  let headerIdx = -1
  let cols = null
  for (let i = 0; i < grid.length; i++) {
    const c = classifyColumns(grid[i])
    if (c.hora >= 0 && c.tipo >= 0 && c.day >= 0) { headerIdx = i; cols = c; break }
  }
  if (headerIdx < 0) {
    return { ok: false, error: 'Não foi possível identificar o cabeçalho (colunas DIA, HORA e MISSA OU CELEBRAÇÃO).' }
  }

  const { month, year } = parseMonthYearFromHeader(grid[headerIdx].join(' '))

  const rows = []
  let lastDay = null
  for (let i = headerIdx + 1; i < grid.length; i++) {
    const r = grid[i]
    const cell = (idx) => (idx >= 0 && r[idx] != null ? String(r[idx]).trim() : '')
    const rawDay = cell(cols.day)
    const rawHora = cell(cols.hora)
    const rawLocal = cell(cols.local)
    const rawTipo = cell(cols.tipo)
    const rawCeleb = cell(cols.celebrante)

    // Linha totalmente vazia → ignora.
    if (!rawDay && !rawHora && !rawLocal && !rawTipo && !rawCeleb) continue

    // Dia: usa o número da linha ou herda o último dia informado (células mescladas).
    const dm = rawDay.match(/\d{1,2}/)
    let day = null
    if (dm) { day = parseInt(dm[0], 10); lastDay = day } else { day = lastDay }

    const time = normalizeTime(rawHora)
    const typeInfo = normalizeType(rawTipo)
    const isoDate = buildISODate(year, month, day)

    const missing = {
      date: !isoDate,
      time: !time,
      local: !rawLocal,
      type: !typeInfo.type,
    }
    const valid = !missing.date && !missing.time && !missing.local && !missing.type

    rows.push({
      _line: i + 1,
      day,
      day_label: isoDate,
      time_label: time,
      location: rawLocal,
      type: typeInfo.type,
      typeConfident: typeInfo.confident,
      typeRaw: rawTipo,
      celebrant: rawCeleb,
      rawDay,
      rawHora,
      valid,
      needsReview: valid && !typeInfo.confident,
      missing,
    })
  }

  return { ok: true, month, year, rows }
}
