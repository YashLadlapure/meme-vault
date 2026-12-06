import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVault } from '../context/VaultContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import { Modal } from './Modal';

export const FOLDER_COLORS = [
  { name: 'Blue', value: '#0071e3' },
  { name: 'Green', value: '#30a46c' },
  { name: 'Orange', value: '#f08a24' },
  { name: 'Red', value: '#e5484d' },
  { name: 'Purple', value: '#8e4ec6' },
  { name: 'Graphite', value: '#6e6e73' },
];

export function FolderDialog({ onClose }: { onClose: () => void }) {
  const { createFolder } = useVault();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(FOLDER_COLORS[0].value);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrors({ name: 'Give the folder a name' });
      return;
    }
    setBusy(true);
    try {
      const folder = await createFolder({ name: name.trim(), description: description.trim(), color });
      toast.success(`Created “${folder.name}”`);
      onClose();
      navigate(`/folder/${folder._id}`);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="New folder" onClose={onClose} size="sm">
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="folder-name">Name</label>
          <input
            id="folder-name"
            data-autofocus
            value={name}
            maxLength={60}
            placeholder="Reaction images"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'folder-name-err' : undefined}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors({});
            }}
          />
          {errors.name && (
            <p id="folder-name-err" className="field-error">
              {errors.name}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="folder-desc">Description</label>
          <input
            id="folder-desc"
            value={description}
            maxLength={200}
            placeholder="Optional"
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <fieldset className="field">
          <legend>Colour</legend>
          <div className="swatches" role="radiogroup" aria-label="Folder colour">
            {FOLDER_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={color === c.value}
                aria-label={c.name}
                className={`swatch ${color === c.value ? 'is-selected' : ''}`}
                style={{ '--swatch': c.value } as React.CSSProperties}
                onClick={() => setColor(c.value)}
              />
            ))}
          </div>
        </fieldset>

        <footer className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Creating…' : 'Create folder'}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
