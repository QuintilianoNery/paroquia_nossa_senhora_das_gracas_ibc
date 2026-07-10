import { describe, it, expect } from 'vitest'
import {
  normalizeTime,
  normalizeType,
  parseMonthYearFromHeader,
  buildISODate,
  parseScheduleCsv,
} from '@lib/csvImport'

describe('normalizeTime', () => {
  it('normaliza formatos variados para HH:mm', () => {
    expect(normalizeTime('07:00')).toBe('07:00')
    expect(normalizeTime('7h')).toBe('07:00')
    expect(normalizeTime('19h30')).toBe('19:30')
    expect(normalizeTime('7:5')).toBe('07:05')
    expect(normalizeTime('  18:30 ')).toBe('18:30')
  })
  it('retorna null para vazio/ inválido', () => {
    expect(normalizeTime('')).toBeNull()
    expect(normalizeTime('   ')).toBeNull()
    expect(normalizeTime('99:99')).toBeNull()
  })
})

describe('normalizeType', () => {
  it('reconhece tipos corretos com confiança', () => {
    expect(normalizeType('Missa')).toEqual({ type: 'missa', confident: true })
    expect(normalizeType('Celebração')).toEqual({ type: 'celebracao', confident: true })
    expect(normalizeType('Batismo')).toEqual({ type: 'batizado', confident: true })
    expect(normalizeType('Crisma')).toEqual({ type: 'crisma', confident: true })
    expect(normalizeType('Casamento')).toEqual({ type: 'casamento', confident: true })
  })
  it('escolhe o mais próximo em caso de erro de português (sem confiança)', () => {
    expect(normalizeType('Crizma')).toEqual({ type: 'crisma', confident: false })
    const mixa = normalizeType('Mixa')
    expect(mixa.confident).toBe(false)
    expect(mixa.type).toBe('missa')
  })
  it('retorna type null para vazio', () => {
    expect(normalizeType('')).toEqual({ type: null, confident: false })
  })
})

describe('parseMonthYearFromHeader', () => {
  it('extrai mês e ano do cabeçalho', () => {
    expect(parseMonthYearFromHeader('JULHO 2026 DIA')).toEqual({ month: 7, year: 2026 })
    expect(parseMonthYearFromHeader('Agosto 2026 - Dia')).toEqual({ month: 8, year: 2026 })
  })
})

describe('buildISODate', () => {
  it('monta data válida', () => {
    expect(buildISODate(2026, 7, 13)).toBe('2026-07-13')
    expect(buildISODate(2026, 7, 1)).toBe('2026-07-01')
  })
  it('rejeita dia inexistente', () => {
    expect(buildISODate(2026, 2, 30)).toBeNull()
    expect(buildISODate(null, 7, 13)).toBeNull()
  })
})

describe('parseScheduleCsv', () => {
  const csv = `JULHO 2026 DIA;HORA;COMUNIDADES;MISSA OU CELEBRAÇÃO;CELEBRANTE;ATENDIMENTO PAROQUIAL
13;07:00;Igreja Matriz;Missa;Pe. Evaldo;
;19:30;São José;Missa;Pe. André;
14;;;;
15;08:00;Santa Luzia;Batismo;Pe. Evaldo;
16;09:00;Matriz;Crizma;Dom Paulo;
17;10:00;;Missa;Pe. André;`

  const res = parseScheduleCsv(csv)

  it('lê mês/ano do cabeçalho', () => {
    expect(res.ok).toBe(true)
    expect(res.month).toBe(7)
    expect(res.year).toBe(2026)
  })

  it('herda o dia de células em branco (linha mesclada)', () => {
    const saoJose = res.rows.find((r) => r.location === 'São José')
    expect(saoJose.day_label).toBe('2026-07-13')
  })

  it('só marca como válida a linha com data, hora, local e tipo', () => {
    const valids = res.rows.filter((r) => r.valid)
    // linha 14 (só data) e linha 17 (sem local) são inválidas
    expect(valids.map((r) => r.day_label)).toEqual([
      '2026-07-13', '2026-07-13', '2026-07-15', '2026-07-16',
    ])
    const soData = res.rows.find((r) => r.rawDay === '14')
    expect(soData.valid).toBe(false)
    const semLocal = res.rows.find((r) => r._line === 7)
    expect(semLocal.valid).toBe(false)
    expect(semLocal.missing.local).toBe(true)
  })

  it('sinaliza revisão quando o tipo veio com erro de português', () => {
    const crizma = res.rows.find((r) => r.typeRaw === 'Crizma')
    expect(crizma.type).toBe('crisma')
    expect(crizma.needsReview).toBe(true)
  })
})
