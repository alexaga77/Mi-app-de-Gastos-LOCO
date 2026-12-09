import { useTheme } from '../../context/ThemeContext.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import { Panel } from './Panel.jsx';

const OPTIONS = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];

export default function AppearancePanel() {
  const { pref, theme, setPref } = useTheme();
  return (
    <Panel id="appearance" icon={theme === 'dark' ? 'moon' : 'sun'} title="Apariencia">
      <Segmented label="Tema" value={pref} onChange={setPref} options={OPTIONS} />
      <p className="mt-2 text-xs text-slate-500">
        {pref === 'system' ? `Sigue el modo del móvil (ahora ${theme === 'dark' ? 'oscuro' : 'claro'}).` : 'Se guarda en este dispositivo.'}
      </p>
    </Panel>
  );
}
