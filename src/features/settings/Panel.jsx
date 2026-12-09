import Icon from '../../components/ui/Icon.jsx';

export function Panel({ id, icon, title, action, children }) {
  return (
    <section id={id} className="card scroll-mt-20 p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <Icon name={icon} className="size-5 text-slate-500" />
        <h2 className="flex-1 text-base font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
