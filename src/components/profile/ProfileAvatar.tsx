import React, { useState } from 'react';
import { Camera } from 'lucide-react';

interface ProfileAvatarProps {
  avatarUrl: string | null;
  initials: string;
  uploading: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({ avatarUrl, initials, uploading, onUpload }) => {
  const fileRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="relative group">
      <div className="w-28 h-28 rounded-full border-4 border-primary/15 overflow-hidden bg-muted flex items-center justify-center shadow-lg ring-4 ring-background">
        {avatarUrl ? (
          <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
        ) : (
          <span className="text-3xl font-semibold text-muted-foreground">{initials}</span>
        )}
      </div>
      <button
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md hover:opacity-90 transition-opacity border-2 border-background"
      >
        <Camera className="w-3.5 h-3.5" />
      </button>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onUpload} className="hidden" />
      {uploading && (
        <div className="absolute inset-0 rounded-full flex items-center justify-center bg-foreground/40">
          <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
};
