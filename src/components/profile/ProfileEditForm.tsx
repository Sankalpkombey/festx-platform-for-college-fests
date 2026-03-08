import React from 'react';
import { Check, X } from 'lucide-react';

interface College {
  id: string;
  name: string;
}

interface ProfileData {
  display_name: string | null;
  phone: string | null;
  bio: string | null;
  college_id: string | null;
  avatar_url: string | null;
}

interface ProfileEditFormProps {
  draft: ProfileData;
  setDraft: React.Dispatch<React.SetStateAction<ProfileData>>;
  colleges: College[];
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

export const ProfileEditForm: React.FC<ProfileEditFormProps> = ({ draft, setDraft, colleges, saving, onSave, onCancel }) => {
  return (
    <div className="space-y-4 mb-6 bg-card rounded-2xl border border-border p-5 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-foreground">Edit Profile</h3>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
          >
            <X className="w-3 h-3" /> Cancel
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <Check className="w-3 h-3" /> {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Display Name</label>
        <input
          type="text"
          value={draft.display_name || ''}
          onChange={(e) => setDraft((d) => ({ ...d, display_name: e.target.value }))}
          className="w-full h-11 px-4 rounded-xl border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring/50 transition-all"
          placeholder="Your name"
          maxLength={100}
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Phone Number</label>
        <input
          type="tel"
          value={draft.phone || ''}
          onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
          className="w-full h-11 px-4 rounded-xl border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring/50 transition-all"
          placeholder="+91 98765 43210"
          maxLength={20}
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">College</label>
        <select
          value={draft.college_id || ''}
          onChange={(e) => setDraft((d) => ({ ...d, college_id: e.target.value || null }))}
          className="w-full h-11 px-4 rounded-xl border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring/50 transition-all"
        >
          <option value="">Select college</option>
          {colleges.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-[11px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Bio</label>
        <textarea
          value={draft.bio || ''}
          onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
          className="w-full min-h-[100px] px-4 py-3 rounded-xl border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring/50 transition-all resize-none"
          placeholder="Tell us about yourself..."
          maxLength={500}
        />
        <p className="text-[10px] text-muted-foreground mt-1 text-right">{(draft.bio || '').length}/500</p>
      </div>
    </div>
  );
};
