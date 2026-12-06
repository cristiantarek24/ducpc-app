import React, { useEffect, useState } from 'react';

// A member's picture, or their initials when there is none.
//
// The picture comes from /avatar/<id>. If the member never uploaded one, if the
// file cannot be loaded, or if the browser cannot decode it, the <img> fires
// onError and the initials are drawn instead, so a bad file can never leave a
// broken-image icon or break the page around it.
export function initialsOf(name, fallback = '?') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  const first = Array.from(parts[0])[0] || '';
  const last = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] : '';
  return (first + last).toUpperCase() || fallback;
}

export function avatarSrc(id, version) {
  if (!id) return null;
  return `/avatar/${encodeURIComponent(id)}?v=${version || 0}`;
}

export default function Avatar({ id, name, src, size = 'md', className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const show = src && !failed;
  return (
    <span className={`avatar avatar-${size} ${className}`} aria-hidden="true">
      {show ? (
        <img src={src} alt="" onError={() => setFailed(true)} loading="lazy" />
      ) : (
        <span className="avatar-initials">{initialsOf(name)}</span>
      )}
    </span>
  );
}

// Convenience for "the picture of this stored user".
export function userAvatarSrc(user) {
  if (!user || !user.hasAvatar) return null;
  return avatarSrc(user.id, user.avatarUpdatedAt ? Date.parse(user.avatarUpdatedAt) : 0);
}
