import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ChevronLeftIcon, ImageIcon, SearchIcon, UploadIcon } from '../components/icons';
import { LazyImage } from '../components/LazyImage';
import { Lightbox } from '../components/Lightbox';
import { MasonrySkeleton } from '../components/Skeletons';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';
import { api, ApiError } from '../lib/api';
import type { FolderSummary, Meme } from '../types';
import NotFound from './NotFound';

export default function FolderPage() {
  const { folderId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const { openUpload, uploadedAt, reload } = useVault();

  const [folder, setFolder] = useState<FolderSummary | null>(null);
  const [memes, setMemes] = useState<Meme[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    api.memes
      .list(folderId, 1, ctrl.signal)
      .then((res) => {
        setFolder(res.folder);
        setMemes(res.memes);
        setTotal(res.total);
        setPage(1);
        setHasMore(res.hasMore);
        setStatus('ready');
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        setStatus(err instanceof ApiError && err.status === 404 ? 'missing' : 'error');
      });
    return () => ctrl.abort();
  }, [folderId, uploadedAt]);

  // a search result links here with ?meme=<id>
  const linkedMeme = params.get('meme');
  useEffect(() => {
    if (!linkedMeme || status !== 'ready' || loadingMore) return;
    if (memes.some((m) => m._id === linkedMeme)) {
      setOpenId(linkedMeme);
      setParams({}, { replace: true });
    } else if (hasMore) {
      void loadMore();
    } else {
      setParams({}, { replace: true });
    }
  }, [linkedMeme, memes, status, hasMore, loadingMore]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await api.memes.list(folderId, page + 1);
      setMemes((list) => [...list, ...res.memes.filter((m) => !list.some((x) => x._id === m._id))]);
      setPage(res.page);
      setHasMore(res.hasMore);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoadingMore(false);
    }
  };

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? memes.filter((m) => m.title.toLowerCase().includes(q)) : memes;
  }, [memes, filter]);

  const openIndex = openId ? visible.findIndex((m) => m._id === openId) : -1;

  const onDeleted = useCallback(
    (id: string) => {
      setMemes((list) => list.filter((m) => m._id !== id));
      setTotal((n) => n - 1);
      setOpenId(null);
      void reload();
    },
    [reload]
  );

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
    if (files.length) openUpload(folderId, files);
  };

  if (status === 'missing') return <NotFound />;

  return (
    <div
      className={`folder-page ${dragging ? 'is-dragging' : ''}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <Link to="/" className="back-link">
        <ChevronLeftIcon /> Library
      </Link>

      <div className="page-head row">
        <div>
          <h1>{folder?.name ?? ' '}</h1>
          {folder && (
            <p className="page-sub">
              {total} {total === 1 ? 'meme' : 'memes'}
              {folder.description ? ` · ${folder.description}` : ''}
            </p>
          )}
        </div>
        <div className="toolbar glass">
          <label className="filter">
            <SearchIcon />
            <input
              type="search"
              placeholder="Filter"
              aria-label="Filter memes in this folder"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openUpload(folderId)}>
            <UploadIcon /> Add
          </button>
        </div>
      </div>

      {status === 'loading' && <MasonrySkeleton />}

      {status === 'error' && (
        <EmptyState
          icon={<ImageIcon width={28} height={28} />}
          title="Couldn’t load this folder"
          message="Check your connection and try again."
        >
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </EmptyState>
      )}

      {status === 'ready' && memes.length === 0 && (
        <EmptyState
          icon={<ImageIcon width={28} height={28} />}
          title="Nothing here yet"
          message="Drag images onto this page, or use Add to pick files."
        >
          <button type="button" className="btn btn-primary" onClick={() => openUpload(folderId)}>
            <UploadIcon /> Add memes
          </button>
        </EmptyState>
      )}

      {status === 'ready' && memes.length > 0 && visible.length === 0 && (
        <EmptyState
          icon={<SearchIcon width={28} height={28} />}
          title="No matches"
          message={`Nothing in this folder matches “${filter}”.`}
        >
          <button type="button" className="btn btn-ghost" onClick={() => setFilter('')}>
            Clear filter
          </button>
        </EmptyState>
      )}

      {status === 'ready' && visible.length > 0 && (
        <>
          <ul className="masonry">
            {visible.map((meme, i) => (
              <li key={meme._id}>
                <button type="button" className="masonry-item" onClick={() => setOpenId(meme._id)}>
                  <LazyImage
                    src={meme.imageUrl}
                    alt={meme.title}
                    width={560}
                    naturalWidth={meme.width}
                    naturalHeight={meme.height}
                    eager={i < 4}
                  />
                  <span className="masonry-title">{meme.title}</span>
                </button>
              </li>
            ))}
          </ul>
          {hasMore && !filter && (
            <div className="load-more">
              <button type="button" className="btn btn-ghost" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}

      {dragging && <div className="drop-hint">Drop to upload to {folder?.name}</div>}

      {openIndex >= 0 && (
        <Lightbox
          memes={visible}
          index={openIndex}
          onIndex={(i) => setOpenId(visible[i]._id)}
          onClose={() => setOpenId(null)}
          onDeleted={onDeleted}
        />
      )}
    </div>
  );
}
