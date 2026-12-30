import { Capacitor } from '@capacitor/core';
import { eur } from '../../lib/money.js';

// Pinta la tarjeta resumen en un canvas 1080x1920 (formato historia)
const ARROW = new Path2D('M230 47H668L705 92 598 520 530 578H85L47 520 155 103Z M290 82H462V320H615L377 552 135 320H290Z');

export async function drawCard(s, name) {
  await document.fonts?.ready;
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  const font = (w, px, it = true) => `${it ? 'italic ' : ''}${w} ${px}px ${it ? '"Saira Loco"' : '"Inter Loco"'}, system-ui, sans-serif`;
  g.fillStyle = '#1c1b1a'; g.fillRect(0, 0, 1080, 1920);
  // Franja roja inclinada
  g.fillStyle = '#d9163d';
  g.beginPath(); g.moveTo(0, 1180); g.lineTo(1080, 1020); g.lineTo(1080, 1920); g.lineTo(0, 1920); g.fill();
  // Logo
  g.save(); g.translate(80, 90); g.scale(0.16, 0.16); g.fillStyle = '#d9163d'; g.fill(ARROW, 'evenodd'); g.restore();
  g.fillStyle = '#f4efe6';
  g.font = font(900, 54); g.fillText(`${name.toUpperCase()} · ${s.year}`, 210, 160);
  g.font = font(600, 44, false); g.fillStyle = '#a8a29e'; g.fillText('Has gastado', 80, 340);
  g.fillStyle = '#f4efe6'; g.font = font(900, 150); g.fillText(eur(s.total, 0), 72, 500);
  const rows = [
    ['Categoría reina', `${s.top.name} · ${Math.round(s.top.pct)} %`],
    ['Día más caro', `${fmtDate(s.topDay.date)} · ${eur(s.topDay.cents, 0)}`],
    ['Racha sin gastar', `${s.gap.days} días`],
    ['Gastos apuntados', String(s.count)],
  ];
  rows.forEach(([k, v], i) => {
    const y = 640 + i * 120;
    g.font = font(600, 34, false); g.fillStyle = '#a8a29e'; g.fillText(k, 80, y);
    g.font = font(800, 52, false); g.fillStyle = '#f4efe6'; g.fillText(v, 80, y + 58);
  });
  g.fillStyle = '#1c1b1a'; g.font = font(700, 40, false); g.fillText('Tu título', 80, 1400);
  g.fillStyle = '#ffffff'; g.font = font(900, 104);
  wrap(g, s.persona.title.toUpperCase(), 80, 1520, 920, 110);
  g.font = font(500, 40, false); g.fillText(s.persona.line, 80, 1800);
  return c;
}

function wrap(g, text, x, y, max, lh) {
  let line = '';
  for (const w of text.split(' ')) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > max && line) { g.fillText(line, x, y); line = w; y += lh; } else line = t;
  }
  g.fillText(line, x, y);
}

export const fmtDate = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

/** Comparte la tarjeta: en el móvil con el menú de Android; en el navegador, compartir o descargar */
export async function shareCard(s, name) {
  const canvas = await drawCard(s, name);
  const dataUrl = canvas.toDataURL('image/png');
  const file = `mi-${s.year}-en-gastos.png`;
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const { uri } = await Filesystem.writeFile({ path: file, data: dataUrl.split(',')[1], directory: Directory.Cache });
    await Share.share({ title: `Mi ${s.year} en gastos`, files: [uri] });
    return;
  }
  const blob = await (await fetch(dataUrl)).blob();
  const f = new File([blob], file, { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f], title: `Mi ${s.year} en gastos` });
  const a = document.createElement('a');
  a.href = dataUrl; a.download = file; a.click();
}
