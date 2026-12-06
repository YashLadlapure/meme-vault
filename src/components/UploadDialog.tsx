import { useEffect, useRef, useState, type DragEvent } from 'react';
import { api } from '../lib/api';
import { titleFromFilename, validateImage, ACCEPTED_TYPES } from '../lib/files';
import { useVault } from '../context/VaultContext';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';
import { CheckIcon, CloseIcon, UploadIcon } from './icons';

interface Entry {
  id: number;
  file: File;
  title: string;
  preview: string;
  error: string | null;
  status: 'idle' | 'uploading' | 'done' | 'failed';
}

interface UploadDialogProps {
  defaultFolderId?: string;
  initialFiles?: File[];
  onClose: () => void;
  onUploaded: () => void;
}

let entryId = 0;

const toEntry = (file: File): Entry => ({
  id: ++entryId,
  file,
  title: titleFromFilename(file.name),
  preview: URL.createObjectURL(file),
  error: validateImage(file),
  status: 'idle',
});

export function UploadDialog({ defaultFolderId, initialFiles, onClose, onUploaded }: UploadDialogProps) {
  const { folders, openNewFolder } = useVault();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [folderId, setFolderId] = useState(defaultFolderId ?? folders[0]?._id ?? '');
  const [entries, setEntries] = useState<Entry[]>(() => (initialFiles ?? []).map(toEntry));
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const previews = useRef<string[]>([]);
  previews.current = entries.map((e) => e.preview);
  useEffect(() => () => previews.current.forEach(URL.revokeObjectURL), []);

  const addFiles = (list: FileList | File[]) => {
    const next = Array.from(list).map(toEntry);
    setEntries((current) => [...current, ...next].slice(0, 20));
  };

  const update = (id: number, patch: Partial<Entry>) =>
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const remove = (id: number) => {
    setEntries((list) => {
      const gone = list.find((e) => e.id === id);
      if (gone) URL.revokeObjectURL(gone.preview);
      return list.filter((e) => e.id !== id);
    });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  const ready = entries.filter((e) => !e.error && e.status !== 'done');
  const canSubmit = Boolean(folderId) && ready.length > 0 && ready.every((e) => e.title.trim()) && !busy;

  const submit = async () => {
    setBusy(true);
    let uploaded = 0;
    for (const entry of ready) {
      update(entry.id, { status: 'uploading' });
      const form = new FormData();
      form.append('folderId', folderId);
      form.append('title', entry.title.trim());
      form.append('image', entry.file);
      try {
        await api.memes.upload(form);
        update(entry.id, { status: 'done' });
        uploaded += 1;
      } catch (err) {
        update(entry.id, { status: 'failed', error: (err as Error).message });
      }
    }
    setBusy(false);
    if (uploaded > 0) {
      onUploaded();
      toast.success(uploaded === 1 ? 'Meme uploaded' : `${uploaded} memes uploaded`);
    }
    if (uploaded === ready.length) onClose();
  };

  if (folders.length === 0) {
    return (
      <Modal title="Upload memes" onClose={onClose} size="sm">
        <p className="modal-copy">Memes live in folders. Create your first folder, then add images to it.</p>
        <footer className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Not now
          </button>
          <button type="button" className="btn btn-primary" data-autofocus onClick={openNewFolder}>
            New folder
          </button>
        </footer>
      </Modal>
    );
  }

  return (
    <Modal title="Upload memes" onClose={onClose} size="lg">
      <div className="field">
        <label htmlFor="upload-folder">Folder</label>
        <select id="upload-folder" value={folderId} onChange={(e) => setFolderId(e.target.value)}>
          {folders.map((f) => (
            <option key={f._id} value={f._id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      <div
        className={`dropzone ${dragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <UploadIcon width={26} height={26} />
        <p>
          Drop images here or{' '}
          <button type="button" className="link-btn" data-autofocus onClick={() => input.current?.click()}>
            browse
          </button>
        </p>
        <small>JPG, PNG, GIF or WebP, up to 4 MB each</small>
        <input
          ref={input}
          type="file"
          hidden
          multiple
          accept={ACCEPTED_TYPES.join(',')}
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {entries.length > 0 && (
        <ul className="upload-list">
          {entries.map((entry) => (
            <li key={entry.id} className={`upload-row ${entry.error ? 'has-error' : ''}`}>
              <img src={entry.preview} alt="" />
              <div className="upload-fields">
                <input
                  aria-label={`Title for ${entry.file.name}`}
                  value={entry.title}
                  maxLength={100}
                  disabled={entry.status === 'uploading' || entry.status === 'done'}
                  onChange={(e) => update(entry.id, { title: e.target.value })}
                />
                <small>{entry.error ?? statusLabel(entry)}</small>
              </div>
              {entry.status === 'done' ? (
                <CheckIcon className="upload-done" />
              ) : (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remove ${entry.file.name}`}
                  disabled={entry.status === 'uploading'}
                  onClick={() => remove(entry.id)}
                >
                  <CloseIcon />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <footer className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" onClick={submit} disabled={!canSubmit}>
          {busy ? 'Uploading…' : ready.length > 1 ? `Upload ${ready.length} memes` : 'Upload'}
        </button>
      </footer>
    </Modal>
  );
}

function statusLabel(entry: Entry): string {
  if (entry.status === 'uploading') return 'Uploading…';
  if (entry.status === 'done') return 'Uploaded';
  return `${(entry.file.size / 1024).toFixed(0)} KB`;
}
