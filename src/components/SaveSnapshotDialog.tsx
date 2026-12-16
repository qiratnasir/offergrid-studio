import { useEffect, useRef, useState, type FormEvent } from "react";

interface SaveSnapshotDialogProps {
  open: boolean;
  defaultName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

/** Modal built on the native <dialog>, which gives focus trapping and Esc-to-close for free. */
export function SaveSnapshotDialog({ open, defaultName, onSave, onClose }: SaveSnapshotDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(name.trim() || defaultName);
    setName("");
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="save-title"
      className="m-auto w-[min(92vw,420px)] rounded-xl border border-line bg-surface p-0 text-ink"
    >
      <form onSubmit={submit} className="space-y-4 p-5">
        <div>
          <h2 id="save-title" className="text-base font-semibold">
            Save snapshot
          </h2>
          <p className="mt-1 text-xs text-muted">Name this role so you can compare it later. Stored in this browser only.</p>
        </div>
        <div>
          <label htmlFor="snapshot-name" className="mb-1 block text-[13px] font-medium">
            Role name
          </label>
          <input
            id="snapshot-name"
            type="text"
            maxLength={60}
            value={name}
            placeholder="Senior DevOps Engineer — Berlin"
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted/70 focus:border-brand"
            autoFocus
          />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-line px-3 py-1.5 text-[13px] font-semibold hover:border-brand">
            Cancel
          </button>
          <button type="submit" className="rounded-lg bg-brand-ink px-3 py-1.5 text-[13px] font-semibold text-on-brand hover:opacity-90">
            Save snapshot
          </button>
        </div>
      </form>
    </dialog>
  );
}
