import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useVault } from '../context/VaultContext';
import { useTheme } from '../hooks/useTheme';
import { isMac } from '../lib/files';
import { LogoMark, MoonIcon, SearchIcon, SignOutIcon, SunIcon, UploadIcon } from './icons';

export function AppShell() {
  const { user, signOut } = useAuth();
  const { openPalette, openUpload } = useVault();
  const { theme, toggle } = useTheme();
  const modKey = isMac() ? '⌘' : 'Ctrl';

  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="nav glass">
        <div className="nav-inner">
          <Link to="/" className="brand" aria-label="MemeVault home">
            <LogoMark />
            <span>MemeVault</span>
          </Link>

          <button type="button" className="search-trigger" onClick={openPalette}>
            <SearchIcon />
            <span className="search-label">Search</span>
            <kbd>{modKey} K</kbd>
          </button>

          <div className="nav-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openUpload()}>
              <UploadIcon />
              <span className="hide-sm">Upload</span>
            </button>
            <button
              type="button"
              className="icon-btn neu"
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <button type="button" className="icon-btn neu" onClick={() => void signOut()} aria-label={`Sign out ${user?.username ?? ''}`}>
              <SignOutIcon />
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="page" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
