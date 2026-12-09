// Avatar de perfil: letra cuadrada e inclinada como las del logo LOCO, en rojo sobre negro tiza.
// La P está dibujada a mano; el resto de letras usan la fuente en negrita cursiva.
const TILE = 'M14 0H100V86L86 100H0V14Z';
const GLYPHS = {
  P: 'M46 18H75L78 22 71.75 47 60.5 56H41.5L35.75 79 32 82H21L34.75 27Z M48.25 29H62.25L58.25 45H44.25Z',
};

export default function Avatar({ profile, size = 'size-7' }) {
  const letter = (profile.name.trim()[0] || '?').toUpperCase();
  const glyph = GLYPHS[letter];
  return (
    <svg viewBox="0 0 100 100" className={`${size} shrink-0`} aria-hidden="true">
      <path d={TILE} fill="#1c1b1a" stroke="rgba(255,255,255,0.14)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      {glyph
        ? <path d={glyph} fillRule="evenodd" className="fill-brand" />
        : <text x="50" y="71" textAnchor="middle" fontSize="58" fontWeight="900" fontStyle="italic" className="fill-brand">{letter}</text>}
    </svg>
  );
}
