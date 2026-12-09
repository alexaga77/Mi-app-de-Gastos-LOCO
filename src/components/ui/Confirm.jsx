import Modal from './Modal.jsx';

// Confirmación para acciones que no se pueden deshacer
export default function Confirm({ open, title, text, confirmLabel = 'Confirmar', danger, onConfirm, onClose }) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="text-sm text-slate-600">{text}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Cancelar</button>
        <button className={danger ? 'btn bg-rose-600 text-white hover:brightness-110' : 'btn-primary'} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}
