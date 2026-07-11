import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Normaliza os links de uma notícia (aceita string JSON ou array; campos em
// pt/en) para uma lista de { description, url } com url não-vazia.
export function normalizeNewsLinks(newsItem) {
  const raw = newsItem?.news_links ?? newsItem?.links
  let parsed = raw

  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      parsed = []
    }
  }

  if (!Array.isArray(parsed)) return []
  return parsed
    .map((entry) => ({
      description: String(entry?.description ?? entry?.descricao ?? entry?.name ?? entry?.title ?? '').trim(),
      url: String(entry?.url ?? entry?.link ?? '').trim(),
    }))
    .filter((entry) => entry.url)
}

// Formata a data da notícia (ex.: "5 de julho de 2026"). Retorna '' se vazia.
export function formatNewsDate(value) {
  return value ? format(new Date(value), "d 'de' MMMM 'de' yyyy", { locale: ptBR }) : ''
}
