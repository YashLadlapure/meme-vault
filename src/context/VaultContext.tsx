import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { useHotkeys } from '../hooks/useHotkeys';
import { useToast } from './ToastContext';
import { CommandPalette } from '../components/CommandPalette';
import { FolderDialog } from '../components/FolderDialog';
import { UploadDialog } from '../components/UploadDialog';
import type { Folder } from '../types';

type Dialog =
  | { type: 'palette' }
  | { type: 'folder' }
  | { type: 'upload'; folderId?: string; files?: File[] }
  | null;

interface VaultState {
  folders: Folder[];
  status: 'loading' | 'ready' | 'error';
  // bumped after each upload so open galleries know to refetch
  uploadedAt: number;
  reload: () => Promise<void>;
  createFolder: (input: { name: string; description: string; color: string }) => Promise<Folder>;
  deleteFolder: (id: string) => Promise<void>;
  openPalette: () => void;
  openNewFolder: () => void;
  openUpload: (folderId?: string, files?: File[]) => void;
}

const VaultContext = createContext<VaultState | null>(null);

export function VaultProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [status, setStatus] = useState<VaultState['status']>('loading');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [uploadedAt, setUploadedAt] = useState(0);

  const reload = useCallback(async () => {
    try {
      const { folders: list } = await api.folders.list();
      setFolders(list);
      setStatus('ready');
    } catch (err) {
      setStatus('error');
      toast.error((err as Error).message);
    }
  }, [toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const createFolder = useCallback<VaultState['createFolder']>(async (input) => {
    const folder = await api.folders.create(input);
    setFolders((list) => [folder, ...list]);
    return folder;
  }, []);

  const deleteFolder = useCallback(
    async (id: string) => {
      try {
        await api.folders.remove(id);
        setFolders((list) => list.filter((f) => f._id !== id));
        toast.success('Folder deleted');
      } catch (err) {
        toast.error((err as Error).message);
        throw err;
      }
    },
    [toast]
  );

  const close = useCallback(() => setDialog(null), []);

  useHotkeys([
    { key: 'k', mod: true, run: () => setDialog((d) => (d?.type === 'palette' ? null : { type: 'palette' })) },
    { key: 'n', run: () => setDialog({ type: 'folder' }) },
    { key: 'u', run: () => setDialog({ type: 'upload' }) },
  ]);

  const value = useMemo<VaultState>(
    () => ({
      folders,
      status,
      uploadedAt,
      reload,
      createFolder,
      deleteFolder,
      openPalette: () => setDialog({ type: 'palette' }),
      openNewFolder: () => setDialog({ type: 'folder' }),
      openUpload: (folderId, files) => setDialog({ type: 'upload', folderId, files }),
    }),
    [folders, status, uploadedAt, reload, createFolder, deleteFolder]
  );

  return (
    <VaultContext.Provider value={value}>
      {children}
      {dialog?.type === 'palette' && <CommandPalette onClose={close} />}
      {dialog?.type === 'folder' && <FolderDialog onClose={close} />}
      {dialog?.type === 'upload' && (
        <UploadDialog
          defaultFolderId={dialog.folderId}
          initialFiles={dialog.files}
          onClose={close}
          onUploaded={() => {
            setUploadedAt(Date.now());
            void reload();
          }}
        />
      )}
    </VaultContext.Provider>
  );
}

export function useVault(): VaultState {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault must be used inside VaultProvider');
  return ctx;
}
