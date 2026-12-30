// Tarta hecha con las piezas del logo: placas con el corte y velas inclinadas.
// Solo SVG y CSS para poder usarla también en el aviso de Inicio.
const plate = (x, y, w, h, c = 22) => `M${x + c} ${y}H${x + w}V${y + h - c}L${x + w - c} ${y + h}H${x}V${y + c}Z`;
const CANDLES = [0, 1, 2, 3, 4]; // cinco: el día 5

export default function Cake({ lit = true, still = false, className = '' }) {
  return (
    <svg viewBox="0 0 360 330" className={`cake ${still ? 'cake-still' : ''} ${className}`} aria-hidden="true">
      <g className="cake-tier" style={{ '--d': '0.1s' }}>
        <path d={plate(6, 296, 348, 26, 14)} fill="#f4efe6" opacity="0.16" />
      </g>
      <g className="cake-tier" style={{ '--d': '0.22s' }}>
        <path d={plate(32, 212, 296, 84)} fill="#d9163d" />
        {/* Las barras del pulso del mes, como adorno */}
        {Array.from({ length: 15 }, (_, i) => {
          const h = 14 + ((i * 37) % 34);
          return <path key={i} d={`M${62 + i * 16} ${282 - h}h9l-${h * 0.2} ${h}h-9Z`} fill="#1c1b1a" opacity="0.32" />;
        })}
      </g>
      <g className="cake-tier" style={{ '--d': '0.36s' }}>
        <path d={plate(68, 138, 224, 80, 20)} fill="#f4efe6" />
        {/* Glaseado que cae en escalones */}
        <path d="M88 138H292V166L284 174H268V160H244V184L236 192H222V160H196V172L188 180H172V160H148V188L140 196H126V160H102V168L94 176H68V158Z" fill="#ffcf33" />
      </g>
      <g className="cake-tier" style={{ '--d': '0.5s' }}>
        <path d={plate(108, 88, 144, 54, 16)} fill="#d9163d" />
        <g transform="translate(163 99) scale(0.052)" fill="#f4efe6">
          <path fillRule="evenodd" d="M230 47H668L705 92 598 520 530 578H85L47 520 155 103Z M290 82H462V320H615L377 552 135 320H290Z" />
        </g>
      </g>
      {CANDLES.map(i => {
        const x = 124 + i * 26;
        return (
          <g key={i} className="cake-tier" style={{ '--d': `${0.72 + i * 0.07}s` }}>
            <path d={`M${x + 8} 48h9l-8 40h-9Z`} fill={i % 2 ? '#ffcf33' : '#f4efe6'} />
            <g className={lit ? 'cake-flame' : 'cake-flame cake-out'} style={{ '--i': i }}>
              <path d={`M${x + 15} 12l9 17-6 15h-8l-5-13Z`} fill="#ffcf33" />
              <path d={`M${x + 15} 27l4 8-3 8h-4l-2-7Z`} fill="#f4efe6" />
            </g>
            {!lit && <path className="cake-smoke" style={{ '--i': i }} d={`M${x + 15} 22h5l-4 18h-5Z`} fill="#f4efe6" />}
          </g>
        );
      })}
    </svg>
  );
}
