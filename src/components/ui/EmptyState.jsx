export default function EmptyState({ icon = '🧾', title, text, action }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="text-3xl" aria-hidden="true">{icon}</div>
      <h3 className="text-base font-bold">{title}</h3>
      {text && <p className="max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
