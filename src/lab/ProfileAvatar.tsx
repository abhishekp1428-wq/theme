interface ProfileAvatarProps {
  src?: string;
  alt: string;
  showFrame?: boolean;
}

export function ProfileAvatar({ src, alt, showFrame = true }: ProfileAvatarProps) {
  const frameStyle = showFrame
    ? { background: 'var(--cc-accent-gradient)', padding: 2 }
    : undefined;

  if (src) {
    return (
      <div className="cc-phone-avatar" style={frameStyle}>
        <img src={src} alt={alt} className="cc-phone-avatar-img" />
      </div>
    );
  }

  return (
    <div className="cc-phone-avatar" style={frameStyle} aria-label={alt}>
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="8.5" r="4" />
        <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
      </svg>
    </div>
  );
}
