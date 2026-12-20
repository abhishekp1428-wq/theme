import { useState } from 'react';

interface ProfileAvatarProps {
  src?: string;
  alt: string;
  initials?: string;
  showFrame?: boolean;
  frameUrl?: string;
  size?: number;
}

export function ProfileAvatar({
  src,
  alt,
  initials,
  showFrame = false,
  frameUrl,
  size = 44,
}: ProfileAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [failedFrame, setFailedFrame] = useState<string | null>(null);

  const showImg = Boolean(src && failedSrc !== src);
  const showFrameImg = Boolean(showFrame && frameUrl && failedFrame !== frameUrl);

  return (
    <div
      className="cc-avatar-wrap"
      data-testid="profile-avatar"
      data-framed={showFrame ? 'true' : 'false'}
      style={{ width: size, height: size }}
      aria-label={alt}
    >
      <div className="cc-avatar-inner">
        {showImg && src ? (
          <img
            src={src}
            alt={alt}
            className="cc-avatar-img"
            onError={() => setFailedSrc(src)}
          />
        ) : initials ? (
          <span aria-hidden="true">{initials}</span>
        ) : (
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="8.5" r="4" />
            <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
          </svg>
        )}
      </div>

      {showFrameImg && frameUrl && (
        <img
          src={frameUrl}
          alt=""
          aria-hidden="true"
          data-testid="profile-frame-asset"
          className="cc-avatar-frame-overlay"
          onError={() => setFailedFrame(frameUrl)}
        />
      )}
    </div>
  );
}

