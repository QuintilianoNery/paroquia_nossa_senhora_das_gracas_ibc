// Cabeçalho de seção reutilizável: rótulo + título + divisória.
// Renderiza um fragment (mesma saída de antes), então serve de drop-in
// em qualquer lugar onde o trío aparecia solto.
export default function SectionHeading({ label, title, titleStyle }) {
  return (
    <>
      {label && <span className="section-label">{label}</span>}
      <h2 className="section-title" style={titleStyle}>{title}</h2>
      <div className="divider"></div>
    </>
  )
}
