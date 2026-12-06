import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useVault } from '../context/VaultContext';
import { useDebounce } from '../hooks/useDebounce';
import { useTheme } from '../hooks/useTheme';
import type { Meme } from '../types';
import { Modal } from './Modal';
import { FolderIcon, ImageIcon, MoonIcon, PlusIcon, SearchIcon, SignOutIcon, UploadIcon } from './icons';

interface Item {
  id: string;
  group: 'Actions' | 'Folders' | 'Memes';
  label: string;
  hint?: string;
  icon: ReactNode;
  run: () => void;
}

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { folders, openNewFolder, openUpload } = useVault();
  const { toggle: toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [memes, setMemes] = useState<Meme[]>([]);
  const list = useRef<HTMLUListElement>(null);
  const debounced = useDebounce(query.trim(), 200);

  useEffect(() => {
    if (!debounced) {
      setMemes([]);
      return;
    }
    const ctrl = new AbortController();
    api.memes
      .search(debounced, ctrl.signal)
      .then((res) => setMemes(res.memes))
      .catch(() => {});
    return () => ctrl.abort();
  }, [debounced]);

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const go = (fn: () => void) => () => {
      onClose();
      fn();
    };

    const allActions: Item[] = [
      { id: 'new-folder', group: 'Actions', label: 'New folder', hint: 'N', icon: <PlusIcon />, run: go(openNewFolder) },
      { id: 'upload', group: 'Actions', label: 'Upload memes', hint: 'U', icon: <UploadIcon />, run: go(() => openUpload()) },
      { id: 'theme', group: 'Actions', label: 'Switch theme', icon: <MoonIcon />, run: go(toggleTheme) },
      { id: 'sign-out', group: 'Actions', label: 'Sign out', icon: <SignOutIcon />, run: go(signOut) },
    ];
    const actions = allActions.filter((a) => !q || a.label.toLowerCase().includes(q));

    const folderItems: Item[] = folders
      .filter((f) => !q || f.name.toLowerCase().includes(q))
      .slice(0, 6)
      .map((f) => ({
        id: `folder-${f._id}`,
        group: 'Folders',
        label: f.name,
        hint: `${f.memeCount}`,
        icon: <FolderIcon />,
        run: go(() => navigate(`/folder/${f._id}`)),
      }));

    const folderName = new Map(folders.map((f) => [f._id, f.name]));
    const memeItems: Item[] = q
      ? memes.map((m) => ({
          id: `meme-${m._id}`,
          group: 'Memes',
          label: m.title,
          hint: folderName.get(m.folderId),
          icon: <ImageIcon />,
          run: go(() => navigate(`/folder/${m.folderId}?meme=${m._id}`)),
        }))
      : [];

    return [...actions, ...folderItems, ...memeItems];
  }, [query, memes, folders, navigate, onClose, openNewFolder, openUpload, signOut, toggleTheme]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active, items]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[active]?.run();
    }
  };

  let lastGroup = '';

  return (
    <Modal title="Search" hideTitle onClose={onClose} size="md" className="palette">
      <div className="palette-input" onKeyDown={onKeyDown}>
        <SearchIcon />
        <input
          data-autofocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[active] ? `opt-${items[active].id}` : undefined}
          aria-label="Search folders, memes and actions"
          placeholder="Search folders, memes, actions"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <kbd>Esc</kbd>
      </div>

      <ul id="palette-list" ref={list} role="listbox" className="palette-list" onKeyDown={onKeyDown}>
        {items.length === 0 && <li className="palette-empty">No results for “{query}”</li>}
        {items.map((item, i) => {
          const header = item.group !== lastGroup ? item.group : null;
          lastGroup = item.group;
          return (
            <li key={item.id} role="presentation">
              {header && <div className="palette-group">{header}</div>}
              <div
                id={`opt-${item.id}`}
                role="option"
                aria-selected={i === active}
                className={`palette-item ${i === active ? 'is-active' : ''}`}
                onMouseMove={() => setActive(i)}
                onClick={item.run}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.hint && <small>{item.hint}</small>}
              </div>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
