// Utilidades para exibir o ponto exato de um endereço no Google Maps
// (pré-visualização em <iframe> e link "Abrir no Maps"), sem API key.

// Extrai coordenadas (lat,lng) de uma URL do Google Maps, quando presentes.
// Cobre os formatos mais comuns: @lat,lng / q=lat,lng / !3d..!4d.. / ll= / center=
export function extractLatLng(url) {
  if (!url || typeof url !== 'string') return null
  const patterns = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&]center=(-?\d+\.\d+),(-?\d+\.\d+)/,
  ]
  for (const re of patterns) {
    const m = url.match(re)
    if (m) return { lat: m[1], lng: m[2] }
  }
  return null
}

// Melhor consulta para apontar o ponto exato: usa as coordenadas do
// google_maps_url quando existirem; caso contrário, o endereço cadastrado.
// Normaliza quebras de linha do endereço para uma única linha.
function bestQuery({ google_maps_url, address, name } = {}) {
  const coords = extractLatLng(google_maps_url)
  if (coords) return `${coords.lat},${coords.lng}`
  return String(address || name || '')
    .replace(/\s*\n+\s*/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

// src do <iframe> de pré-visualização, centrado no ponto do endereço.
export function mapEmbedSrc(info) {
  const q = bestQuery(info)
  if (!q) return ''
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`
}

// Link "Abrir no Maps": usa a URL cadastrada quando houver; senão, busca
// pela consulta (coordenadas ou endereço).
export function mapsLink(info) {
  const { google_maps_url } = info || {}
  if (google_maps_url) return google_maps_url
  const q = bestQuery(info)
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : ''
}
