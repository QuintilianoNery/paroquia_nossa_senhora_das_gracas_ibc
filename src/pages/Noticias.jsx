import { useEffect, useState } from 'react'
import { supabase } from '@lib/supabase'
import { normalizeNewsLinks, formatNewsDate } from '@lib/newsLinks'
import { NewsFeaturedCard, NewsSmallCard } from '@components/NewsCard'

const PLACEHOLDER = [
  { id:1, title:'Festa da Padroeira reúne centenas de fiéis em celebração histórica', summary:'A festa em honra a Nossa Senhora das Graças reuniu a comunidade paroquial em três dias de novena, missa campal e procissão pelas ruas do bairro.', content:'', published_at: new Date().toISOString() },
  { id:2, title:'Primeira Comunhão 2026 — inscrições abertas até 30 de junho',        summary:'As inscrições para o Encontro de Primeira Eucaristia estão abertas. Compareça à secretaria paroquial com documentação do batismo.', content:'', published_at: new Date(Date.now()-7*86400000).toISOString() },
  { id:3, title:'Campanha de arrecadação da Pastoral da Criança',                      summary:'Contribua com alimentos não perecíveis e materiais de higiene para apoiar as famílias atendidas pela pastoral.', content:'', published_at: new Date(Date.now()-14*86400000).toISOString() },
  { id:4, title:'Curso de Teologia para Leigos — novas turmas em junho',              summary:'Em parceria com o ITESP, abrimos novas turmas do Curso de Formação para Leigos. Inscrições na secretaria.', content:'', published_at: new Date(Date.now()-21*86400000).toISOString() },
  { id:5, title:'JMJ Diocesana 2026 — inscrições abertas para jovens',                summary:'A Jornada Mundial da Juventude Diocesana acontece em julho. Vagas limitadas para jovens de 16 a 30 anos.', content:'', published_at: new Date(Date.now()-28*86400000).toISOString() },
]

function NoticiaModal({ n, onClose }) {
  const date = formatNewsDate(n.published_at)
  const links = normalizeNewsLinks(n)
  if (!n) return null
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.25rem', color: 'var(--teal-xdark)', lineHeight: 1.3, maxWidth: '90%' }}>{n.title}</h3>
          <button onClick={onClose} aria-label="Fechar" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text-muted)' }}>
            <i className="ti ti-x"></i>
          </button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 6 }}>
            <i className="ti ti-calendar" aria-hidden="true"></i>{date}
          </p>
          {n.image_url && (
            <div style={{ marginBottom: 18, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <img src={n.image_url} alt={n.title} style={{ width: '100%', maxHeight: 320, objectFit: 'cover', display: 'block' }} />
            </div>
          )}
          {(n.content || n.summary) && (
            <div style={{ fontSize: 15, color: 'var(--text-muted)', lineHeight: 1.85 }}>
              {(n.content || n.summary).split('\n').map((p, i) => <p key={i} style={{ marginBottom: 14 }}>{p}</p>)}
            </div>
          )}
          {links.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <h4 style={{ fontFamily: 'var(--font-serif)', color: 'var(--teal-xdark)', fontSize: '1rem', marginBottom: 10 }}>Links relacionados</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {links.map((entry, index) => (
                  <p key={`${entry.url}-${index}`} style={{ margin: 0, color: 'var(--text-muted)', fontSize: 14 }}>
                    <strong style={{ color: 'var(--teal-xdark)' }}>Clique aqui:</strong>{' '}
                    <a href={entry.url} target="_blank" rel="noreferrer" style={{ color: 'var(--teal)', fontWeight: 700, textDecoration: 'underline' }}>
                      {entry.description || entry.url}
                    </a>
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Noticias() {
  const [news,     setNews]     = useState([])
  const [loading,  setLoading]  = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    supabase.from('news').select('*').eq('is_published', true).order('published_at', { ascending: false })
      .then(({ data }) => { if (data) setNews(data); setLoading(false) })
  }, [])

  const list = (!loading && news.length) ? news : PLACEHOLDER

  return (
    <>
      <div className="page-hero">
        <p className="breadcrumb">Início / Notícias</p>
        <h1>Notícias da <span>Paróquia</span></h1>
      </div>

      <section style={{ background: 'var(--cream)', padding: '5rem 2rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <NewsFeaturedCard n={list[0]} onOpen={setSelected} />
            {list.slice(1).map(n => <NewsSmallCard key={n.id} n={n} onOpen={setSelected} />)}
          </div>
        </div>
        <style>{`@media(max-width:640px){section > div > div{grid-template-columns:1fr!important}}`}</style>
      </section>

      {selected && <NoticiaModal n={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
