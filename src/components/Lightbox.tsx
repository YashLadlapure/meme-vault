import { useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { downloadUrl, thumb } from '../lib/image';
import { canShare, copyText, shareLink } from '../lib/share';
import type { Meme } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, LinkIcon, ShareIcon, TrashIcon } from './icons';

interface LightboxProps {
  memes: Meme[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  onDeleted: (id: string) => void;
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export function Lightbox({ memes, index, onIndex, onClose, onDeleted }: LightboxProps) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const meme = memes[index];

  useEffect(() => {
    if (confirming) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
      if (e.key === 'ArrowRight' && index < memes.length - 1) onIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, memes.length, onIndex, confirming]);

  if (!meme) return null;

  const copy = async () => {
    const ok = await copyText(meme.imageUrl);
    if (ok) toast.success('Link copied');
    else toast.error('Could not copy the link');
  };

  const share = async () => {
    try {
      await shareLink(meme.title, meme.imageUrl);
    } catch {
      toast.error('Sharing is not available here');
    }
  };

  const remove = async () => {
    try {
      await api.memes.remove(meme._id);
      toast.success('Meme deleted');
      onDeleted(meme._id);
    } catch (err) {
      toast.error((err as Error).message);
      throw err;
    }
  };

  return (
    <>
      <Modal title={meme.title} hideTitle onClose={onClose} size="xl" className="lightbox">
        <div className="lightbox-stage">
          <button
            type="button"
            className="icon-btn glass nav-arrow left"
            aria-label="Previous meme"
            disabled={index === 0}
            onClick={() => onIndex(index - 1)}
          >
            <ChevronLeftIcon />
          </button>
          <img key={meme._id} src={thumb(meme.imageUrl, 1600)} alt={meme.title} />
          <button
            type="button"
            className="icon-btn glass nav-arrow right"
            aria-label="Next meme"
            disabled={index === memes.length - 1}
            onClick={() => onIndex(index + 1)}
          >
            <ChevronRightIcon />
          </button>
        </div>

        <div className="lightbox-bar glass">
          <div className="lightbox-meta">
            <strong>{meme.title}</strong>
            <span>{dateFormat.format(new Date(meme.createdAt))}</span>
          </div>
          <div className="lightbox-actions">
            <button type="button" className="icon-btn neu" onClick={copy} aria-label="Copy image link" title="Copy link">
              <LinkIcon />
            </button>
            {canShare() && (
              <button type="button" className="icon-btn neu" onClick={share} aria-label="Share" title="Share">
                <ShareIcon />
              </button>
            )}
            <a className="icon-btn neu" href={downloadUrl(meme.imageUrl)} aria-label="Download" title="Download">
              <DownloadIcon />
            </a>
            <button
              type="button"
              className="icon-btn neu danger"
              onClick={() => setConfirming(true)}
              aria-label="Delete meme"
              title="Delete"
            >
              <TrashIcon />
            </button>
          </div>
        </div>
      </Modal>

      {confirming && (
        <ConfirmDialog
          title="Delete this meme?"
          message={`“${meme.title}” will be removed permanently.`}
          confirmLabel="Delete"
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
