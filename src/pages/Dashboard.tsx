import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { FolderIcon, PlusIcon, TrashIcon, UploadIcon } from '../components/icons';
import { LazyImage } from '../components/LazyImage';
import { BentoSkeleton } from '../components/Skeletons';
import { useAuth } from '../context/AuthContext';
import { useVault } from '../context/VaultContext';
import type { Folder } from '../types';

export default function Dashboard() {
  const { user } = useAuth();
  const { folders, status, reload, deleteFolder, openNewFolder, openUpload } = useVault();
  const [pendingDelete, setPendingDelete] = useState<Folder | null>(null);

  const totalMemes = folders.reduce((sum, f) => sum + f.memeCount, 0);
  // the fullest folder gets the large tile
  const featured = folders.reduce<Folder | null>((best, f) => (f.memeCount > (best?.memeCount ?? 0) ? f : best), null);

  return (
    <>
      <div className="page-head">
        <p className="eyebrow">{user?.username}</p>
        <h1>Library</h1>
      </div>

      {status === 'loading' && <BentoSkeleton />}

      {status === 'error' && (
        <EmptyState
          icon={<FolderIcon width={28} height={28} />}
          title="Couldn’t load your library"
          message="The server didn’t respond. Check your connection and try again."
        >
          <button type="button" className="btn btn-primary" onClick={() => void reload()}>
            Try again
          </button>
        </EmptyState>
      )}

      {status === 'ready' && folders.length === 0 && (
        <EmptyState
          icon={<FolderIcon width={28} height={28} />}
          title="No folders yet"
          message="Folders keep your memes sorted. Make one, then drop some images in."
        >
          <button type="button" className="btn btn-primary" onClick={openNewFolder}>
            <PlusIcon /> New folder
          </button>
        </EmptyState>
      )}

      {status === 'ready' && folders.length > 0 && (
        <section className="bento" aria-label="Folders">
          <div className="tile tile-stat">
            <span className="stat-value">{totalMemes}</span>
            <span className="stat-label">{totalMemes === 1 ? 'meme' : 'memes'}</span>
          </div>
          <div className="tile tile-stat">
            <span className="stat-value">{folders.length}</span>
            <span className="stat-label">{folders.length === 1 ? 'folder' : 'folders'}</span>
          </div>
          <div className="tile tile-action">
            <button type="button" className="action-row" onClick={() => openUpload()}>
              <UploadIcon />
              <span>Upload memes</span>
              <kbd>U</kbd>
            </button>
            <button type="button" className="action-row" onClick={openNewFolder}>
              <PlusIcon />
              <span>New folder</span>
              <kbd>N</kbd>
            </button>
          </div>

          {folders.map((folder, i) => (
            <article key={folder._id} className={`folder-card ${folder._id === featured?._id ? 'is-featured' : ''}`}>
              <Link to={`/folder/${folder._id}`} className="folder-link">
                <div className="folder-cover" style={{ '--folder': folder.color } as React.CSSProperties}>
                  {folder.cover ? (
                    <LazyImage src={folder.cover} alt="" width={folder._id === featured?._id ? 800 : 480} fit="cover" eager={i < 3} />
                  ) : (
                    <FolderIcon width={34} height={34} />
                  )}
                </div>
                <div className="folder-body">
                  <h2>{folder.name}</h2>
                  <p>
                    {folder.memeCount} {folder.memeCount === 1 ? 'meme' : 'memes'}
                    {folder.description ? ` · ${folder.description}` : ''}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                className="icon-btn glass folder-delete"
                aria-label={`Delete ${folder.name}`}
                onClick={() => setPendingDelete(folder)}
              >
                <TrashIcon />
              </button>
            </article>
          ))}
        </section>
      )}

      {pendingDelete && (
        <ConfirmDialog
          title={`Delete “${pendingDelete.name}”?`}
          message={
            pendingDelete.memeCount > 0
              ? `This also deletes the ${pendingDelete.memeCount} ${pendingDelete.memeCount === 1 ? 'meme' : 'memes'} inside. It can’t be undone.`
              : 'This folder is empty. It will be removed.'
          }
          confirmLabel="Delete folder"
          onConfirm={() => deleteFolder(pendingDelete._id)}
          onClose={() => setPendingDelete(null)}
        />
      )}
    </>
  );
}
