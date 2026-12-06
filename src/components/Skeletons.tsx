export function BentoSkeleton() {
  return (
    <div className="bento" aria-busy="true" aria-label="Loading library">
      <div className="skeleton tile-stat" />
      <div className="skeleton tile-stat" />
      <div className="skeleton tile-action" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="skeleton folder-skel" />
      ))}
    </div>
  );
}

export function MasonrySkeleton() {
  const heights = [220, 160, 260, 190, 240, 170, 210, 250];
  return (
    <div className="masonry" aria-busy="true" aria-label="Loading memes">
      {heights.map((h, i) => (
        <div key={i} className="skeleton masonry-skel" style={{ height: h }} />
      ))}
    </div>
  );
}
