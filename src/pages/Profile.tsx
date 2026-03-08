import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from '@/components/Navbar';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { SEOHead } from '@/components/SEOHead';
import { Camera, Pencil, X, Check, Users } from 'lucide-react';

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

interface MyClub {
  id: string;
  name: string;
  logo_url: string | null;
  role: 'creator' | 'member';
  status: string;
}

const Profile = () => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileData>({ display_name: null, phone: null, bio: null, college_id: null, avatar_url: null });
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [draft, setDraft] = useState<ProfileData>({ display_name: null, phone: null, bio: null, college_id: null, avatar_url: null });
  const [myClubs, setMyClubs] = useState<MyClub[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { navigate('/'); return; }
      setUser(session.user);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      if (!session) { navigate('/'); return; }
      setUser(session.user);
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchColleges();
      fetchMyClubs();
    }
  }, [user]);

  const fetchMyClubs = async () => {
    if (!user) return;

    // Clubs created by user
    const { data: created } = await supabase
      .from('student_teams')
      .select('id, name, logo_url, status')
      .eq('created_by', user.id);

    // Clubs where user is a member
    const { data: memberships } = await supabase
      .from('team_members')
      .select('team_id, status, student_teams(id, name, logo_url)')
      .eq('user_id', user.id);

    const clubs: MyClub[] = [];
    const seen = new Set<string>();

    (created || []).forEach((t: any) => {
      seen.add(t.id);
      clubs.push({ id: t.id, name: t.name, logo_url: t.logo_url, role: 'creator', status: t.status });
    });

    (memberships || []).forEach((m: any) => {
      const team = m.student_teams;
      if (team && !seen.has(team.id)) {
        seen.add(team.id);
        clubs.push({ id: team.id, name: team.name, logo_url: team.logo_url, role: 'member', status: m.status });
      }
    });

    setMyClubs(clubs);
  };

  const fetchProfile = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('display_name, phone, bio, college_id, avatar_url')
      .eq('user_id', user.id)
      .maybeSingle();
    if (data) {
      setProfile(data as ProfileData);
      setDraft(data as ProfileData);
    }
    setLoading(false);
  };

  const fetchColleges = async () => {
    const { data } = await supabase.from('colleges').select('id, name').order('name');
    if (data) setColleges(data);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !user) return;
    const file = e.target.files[0];

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast({ title: 'Invalid file type', description: 'Please upload a JPG, PNG, or WebP image', variant: 'destructive' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Image must be less than 2MB', variant: 'destructive' });
      return;
    }

    setUploading(true);
    const ext = file.name.split('.').pop();
    const fileName = `${user.id}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file, { upsert: true });
    if (uploadError) {
      toast({ title: 'Upload failed', description: uploadError.message, variant: 'destructive' });
      setUploading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName);

    // Save avatar URL immediately
    await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('user_id', user.id);
    setProfile((p) => ({ ...p, avatar_url: publicUrl }));
    setDraft((d) => ({ ...d, avatar_url: publicUrl }));
    setUploading(false);
    toast({ title: 'Photo updated' });
  };

  const startEditing = () => {
    setDraft({ ...profile });
    setEditing(true);
  };

  const cancelEditing = () => {
    setDraft({ ...profile });
    setEditing(false);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: draft.display_name,
        phone: draft.phone,
        bio: draft.bio,
        college_id: draft.college_id,
      })
      .eq('user_id', user.id);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setProfile({ ...draft });
      setEditing(false);
      toast({ title: 'Profile updated' });
    }
    setSaving(false);
  };

  const collegeName = colleges.find((c) => c.id === profile.college_id)?.name;
  const initials = (profile.display_name || user?.email || '?').slice(0, 2).toUpperCase();

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 px-4 md:px-8 text-center text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <>
      <SEOHead title="My Profile" description="View and edit your profile" />
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 px-4 md:px-8 max-w-2xl mx-auto">

          {/* Profile Header */}
          <div className="flex items-start gap-6 mb-10">
            {/* Avatar */}
            <div className="relative group shrink-0">
              <div className="w-24 h-24 md:w-28 md:h-28 border-2 border-foreground/10 overflow-hidden bg-muted flex items-center justify-center">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl md:text-3xl font-medium text-muted-foreground">{initials}</span>
                )}
              </div>
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 transition-colors cursor-pointer"
              >
                <Camera className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} className="hidden" />
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>

            {/* Name & Meta */}
            <div className="flex-1 min-w-0 pt-1">
              <h1 className="text-2xl md:text-3xl font-medium truncate">
                {profile.display_name || 'Unnamed User'}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">{user?.email}</p>
              {collegeName && (
                <p className="text-sm text-muted-foreground mt-0.5">{collegeName}</p>
              )}
              {profile.bio && !editing && (
                <p className="text-sm text-foreground/70 mt-3 line-clamp-3">{profile.bio}</p>
              )}
            </div>

            {/* Edit Toggle */}
            <div className="shrink-0">
              {!editing ? (
                <button
                  onClick={startEditing}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium uppercase border border-foreground/20 hover:border-foreground transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={cancelEditing}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium uppercase border border-foreground/20 hover:border-foreground transition-colors"
                  >
                    <X className="w-3.5 h-3.5" /> Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium uppercase border border-foreground bg-foreground text-background hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Profile Fields */}
          {editing ? (
            <div className="space-y-5 border-t border-foreground/10 pt-8">
              <div>
                <label className="block text-[11px] font-medium uppercase text-muted-foreground mb-2">Display Name</label>
                <input
                  type="text"
                  value={draft.display_name || ''}
                  onChange={(e) => setDraft({ ...draft, display_name: e.target.value })}
                  className="w-full h-[46px] px-4 border border-foreground/20 text-sm bg-background focus:outline-none focus:border-foreground transition-colors"
                  placeholder="Your name"
                  maxLength={100}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase text-muted-foreground mb-2">Phone Number</label>
                <input
                  type="tel"
                  value={draft.phone || ''}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="w-full h-[46px] px-4 border border-foreground/20 text-sm bg-background focus:outline-none focus:border-foreground transition-colors"
                  placeholder="+91 98765 43210"
                  maxLength={20}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase text-muted-foreground mb-2">College</label>
                <select
                  value={draft.college_id || ''}
                  onChange={(e) => setDraft({ ...draft, college_id: e.target.value || null })}
                  className="w-full h-[46px] px-4 border border-foreground/20 text-sm bg-background focus:outline-none focus:border-foreground transition-colors"
                >
                  <option value="">Select college</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase text-muted-foreground mb-2">Bio</label>
                <textarea
                  value={draft.bio || ''}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  className="w-full min-h-[120px] px-4 py-3 border border-foreground/20 text-sm bg-background focus:outline-none focus:border-foreground transition-colors resize-none"
                  placeholder="Tell organizers a bit about yourself..."
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground mt-1">{(draft.bio || '').length}/500</p>
              </div>
            </div>
          ) : (
            <div className="border-t border-foreground/10 pt-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-[11px] font-medium uppercase text-muted-foreground mb-1">Phone</p>
                  <p className="text-sm">{profile.phone || <span className="text-muted-foreground italic">Not set</span>}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase text-muted-foreground mb-1">College</p>
                  <p className="text-sm">{collegeName || <span className="text-muted-foreground italic">Not selected</span>}</p>
                </div>
              </div>
              {profile.bio && (
                <div>
                  <p className="text-[11px] font-medium uppercase text-muted-foreground mb-1">Bio</p>
                  <p className="text-sm whitespace-pre-wrap">{profile.bio}</p>
                </div>
              )}
            </div>
           )}

          {/* My Clubs */}
          <div className="border-t border-foreground/10 pt-8 mt-8">
            <div className="flex items-center gap-2 mb-5">
              <Users className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-[11px] font-medium uppercase text-muted-foreground">My Clubs</h2>
            </div>
            {myClubs.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">You haven't joined or created any clubs yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {myClubs.map((club) => (
                  <div
                    key={club.id}
                    onClick={() => navigate(`/teams/${club.id}`)}
                    className="flex items-center gap-3 p-3 border border-foreground/10 hover:border-foreground/30 transition-colors cursor-pointer"
                  >
                    {club.logo_url ? (
                      <img src={club.logo_url} alt={club.name} className="w-10 h-10 object-contain shrink-0" />
                    ) : (
                      <div className="w-10 h-10 bg-muted flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{club.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] uppercase text-muted-foreground">
                          {club.role === 'creator' ? 'Creator' : 'Member'}
                        </span>
                        <span className={`text-[10px] uppercase ${
                          club.status === 'approved' ? 'text-green-600' :
                          club.status === 'pending' ? 'text-yellow-600' : 'text-destructive'
                        }`}>
                          {club.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Profile;