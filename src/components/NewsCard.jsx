import { normalizeNewsLinks, formatNewsDate } from '@lib/newsLinks'

// Link "Clique aqui: ..." do primeiro link da notícia (para no clique do card).
function FirstLink({ firstLink, clamp }) {
  if (!firstLink) return null
  const clampStyle = clamp
    ? { display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }
    : {}
  return (
    <p style={{ marginBottom: 10, fontSize: 13, ...clampStyle }}>
      <strong style={{ color: 'var(--teal-xdark)' }}>Clique aqui:</strong>{' '}
      <a
        href={firstLink.url}
        target="_blank"
        rel="noreferrer"
        style={{ color: 'var(--teal)', fontWeight: 700, textDecoration: 'underline' }}
        onClick={(e) => e.stopPropagation()}
      >
        {firstLink.description || firstLink.url}
      </a>
    </p>
  )
}

// Handlers comuns de acessibilidade/clique dos cards (abrir a notícia).
function openProps(n, onOpen) {
  return {
    onClick: () => onOpen?.(n),
    role: 'button',
    tabIndex: 0,
    'aria-label': `Ler notícia: ${n.title}`,
    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen?.(n) } },
  }
}

// Card de notícia em destaque (imagem à esquerda, ocupa a linha inteira).
export function NewsFeaturedCard({ n, onOpen, badge = 'Mais Recente' }) {
  if (!n) return null
  const date = formatNewsDate(n.published_at)
  const firstLink = normalizeNewsLinks(n)[0]
  return (
    <article
      {...openProps(n, onOpen)}
      style={{
        gridColumn: '1 / -1', background: '#fff', borderRadius: 10, overflow: 'hidden',
        display: 'grid', gridTemplateColumns: '220px 1fr', border: '1px solid var(--border)',
        cursor: 'pointer', transition: 'box-shadow .2s', minHeight: 220, height: 220,
      }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-lg)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = ''}
    >
      <div style={{ background: 'linear-gradient(135deg, var(--teal-xdark), var(--teal))', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 220, height: '100%', position: 'relative', overflow: 'hidden' }}>
        {n.image_url ? (
          <img src={n.image_url} alt={n.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        ) : (
          <i className="ti ti-building-church" style={{ fontSize: 80, color: 'rgba(255,255,255,.1)' }} aria-hidden="true"></i>
        )}
        <span style={{ position: 'absolute', top: 16, left: 16, background: 'var(--gold)', color: 'var(--teal-xdark)', fontSize: 10, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', padding: '5px 12px', borderRadius: 3 }}>{badge}</span>
      </div>
      <div style={{ padding: '1rem 1.1rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', overflow: 'hidden' }}>
        <span style={{ display: 'inline-flex', alignSelf: 'flex-start', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--teal)', background: 'var(--teal-xlight)', padding: '3px 10px', borderRadius: 3, marginBottom: 10 }}>NOVO</span>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', color: 'var(--teal-xdark)', lineHeight: 1.25, marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.title}</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 10, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.summary}</p>
        <FirstLink firstLink={firstLink} clamp />
        <p style={{ fontSize: 12, color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 'auto' }}>
          <i className="ti ti-calendar" aria-hidden="true"></i>{date}
        </p>
      </div>
      <style>{`@media(max-width:680px){article{grid-template-columns:120px 1fr!important;min-height:120px!important;height:120px!important}article > div:first-child{width:120px!important}}`}</style>
    </article>
  )
}

// Card de notícia compacto (imagem quadrada à esquerda).
export function NewsSmallCard({ n, onOpen }) {
  if (!n) return null
  const date = formatNewsDate(n.published_at)
  const firstLink = normalizeNewsLinks(n)[0]
  return (
    <article
      {...openProps(n, onOpen)}
      style={{ background: '#fff', borderRadius: 8, border: '1px solid var(--border)', overflow: 'hidden', cursor: 'pointer', transition: 'box-shadow .2s, transform .2s', display: 'flex' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-md)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = '' }}
    >
      <div style={{ width: 110, aspectRatio: '1 / 1', flexShrink: 0, background: 'linear-gradient(135deg,var(--cream-dark),var(--border))', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {n.image_url ? (
          <img src={n.image_url} alt={n.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        ) : (
          <i className="ti ti-news" style={{ fontSize: 48, color: 'var(--teal)', opacity: .25 }} aria-hidden="true"></i>
        )}
      </div>
      <div style={{ padding: '1rem .95rem', minWidth: 0 }}>
        <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--teal-xdark)', lineHeight: 1.3, marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.title}</h4>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 10, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.summary}</p>
        <FirstLink firstLink={firstLink} />
        <p style={{ fontSize: 12, color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: 5 }}>
          <i className="ti ti-calendar" aria-hidden="true"></i>{date}
        </p>
      </div>
    </article>
  )
}
