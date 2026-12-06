import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="fatal">
      <p className="eyebrow">404</p>
      <h1>That page doesn’t exist</h1>
      <p>The link may be old, or the folder was deleted.</p>
      <Link to="/" className="btn btn-primary">
        Back to library
      </Link>
    </main>
  );
}
