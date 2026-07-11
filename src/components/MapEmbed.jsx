import { mapEmbedSrc } from '@lib/maps'

// Componente único de exibição de mapa.
// Recebe `info` ({ google_maps_url?, address?, name? }) e mostra o ponto
// exato do endereço cadastrado num <iframe> do Google Maps (sem API key).
// Retorna null quando não há endereço/coordenadas para exibir.
export default function MapEmbed({
  info,
  title = 'Localização no mapa',
  height = 220,
  borderColor = 'var(--border)',
  radius = 8,
  style,
}) {
  const src = mapEmbedSrc(info)
  if (!src) return null
  return (
    <div style={{ borderRadius: radius, overflow: 'hidden', border: `1px solid ${borderColor}`, ...style }}>
      <iframe
        title={title}
        src={src}
        width="100%"
        height={height}
        style={{ border: 0, display: 'block' }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    </div>
  )
}
