import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from '@/components/Navbar';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { SEOHead } from '@/components/SEOHead';
import { Camera, Pencil, X, Check, Users, ChevronRight, Mail, Phone, GraduationCap, FileText, LogOut, CalendarDays, MapPin } from 'lucide-react';
import { format } from 'date-fns';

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

interface MyEvent {
  id: string;
  title: string;
  date: string;
  address: string;
  background_image_url: string;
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
  const [myEvents, setMyEvents] = useState<MyEvent[]>([]);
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
      fetchMyEvents();
    }
  }, [user]);

  const fetchMyEvents = async () => {
    if (!user) return;
    const { data: regs } = await supabase
      .from('event_registrations')
      .select('event_id, events(id, title, date, address, background_image_url)')
      .eq('user_id', user.id);

    const events: MyEvent[] = (regs || [])
      .map((r: any) => r.events)
      .filter(Boolean);
    setMyEvents(events);
  };

  const fetchMyClubs = async () => {
    if (!user) return;
    const { data: created } = await supabase
      .from('student_teams')
      .select('id, name, logo_url, status')
      .eq('created_by', user.id);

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

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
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
        <div className="pt-28 pb-20 px-4 md:px-8 max-w-lg mx-auto">

          {/* Centered Profile Header */}
          <div className="flex flex-col items-center text-center mb-8">
            {/* Avatar */}
            <div className="relative group mb-4">
              <div className="w-28 h-28 rounded-full border-4 border-primary/20 overflow-hidden bg-muted flex items-center justify-center shadow-lg">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-semibold text-muted-foreground">{initials}</span>
                )}
              </div>
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md hover:opacity-90 transition-opacity border-2 border-background"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} className="hidden" />
              {uploading && (
                <div className="absolute inset-0 rounded-full flex items-center justify-center bg-foreground/40">
                  <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>

            {/* Name & Info */}
            <h1 className="text-xl font-semibold text-foreground">
              {profile.display_name || 'Unnamed User'}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">{user?.email}</p>
            {collegeName && (
              <p className="text-xs text-muted-foreground mt-1">{collegeName}</p>
            )}

            {/* Edit Profile Button */}
            {!editing ? (
              <button
                onClick={startEditing}
                className="mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity shadow-sm"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit Profile
              </button>
            ) : (
              <div className="flex gap-2 mt-4">
                <button
                  onClick={cancelEditing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            )}
          </div>

          {/* Edit Form */}
          {editing && (
            <div className="space-y-4 mb-8 bg-card rounded-xl border border-border p-5">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Display Name</label>
                <input
                  type="text"
                  value={draft.display_name || ''}
                  onChange={(e) => setDraft({ ...draft, display_name: e.target.value })}
                  className="w-full h-11 px-4 rounded-lg border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  placeholder="Your name"
                  maxLength={100}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={draft.phone || ''}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="w-full h-11 px-4 rounded-lg border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  placeholder="+91 98765 43210"
                  maxLength={20}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">College</label>
                <select
                  value={draft.college_id || ''}
                  onChange={(e) => setDraft({ ...draft, college_id: e.target.value || null })}
                  className="w-full h-11 px-4 rounded-lg border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                >
                  <option value="">Select college</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Bio</label>
                <textarea
                  value={draft.bio || ''}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  className="w-full min-h-[100px] px-4 py-3 rounded-lg border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring transition-all resize-none"
                  placeholder="Tell us about yourself..."
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground mt-1 text-right">{(draft.bio || '').length}/500</p>
              </div>
            </div>
          )}

          {/* Profile Info Cards */}
          {!editing && (
            <div className="space-y-3 mb-8">
              <div className="bg-card rounded-xl border border-border overflow-hidden divide-y divide-border">
                <ProfileRow icon={<Mail className="w-4 h-4" />} label="Email" value={user?.email || ''} />
                <ProfileRow icon={<Phone className="w-4 h-4" />} label="Phone" value={profile.phone || 'Not set'} muted={!profile.phone} />
                <ProfileRow icon={<GraduationCap className="w-4 h-4" />} label="College" value={collegeName || 'Not selected'} muted={!collegeName} />
              </div>

              {profile.bio && (
                <div className="bg-card rounded-xl border border-border p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">Bio</span>
                  </div>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{profile.bio}</p>
                </div>
              )}
            </div>
          )}

          {/* My Clubs Section */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3 px-1">
              <Users className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">My Clubs</h2>
            </div>
            {myClubs.length === 0 ? (
              <div className="bg-card rounded-xl border border-border p-5 text-center">
                <p className="text-sm text-muted-foreground">You haven't joined or created any clubs yet.</p>
              </div>
            ) : (
              <div className="bg-card rounded-xl border border-border overflow-hidden divide-y divide-border">
                {myClubs.map((club) => (
                  <div
                    key={club.id}
                    onClick={() => navigate(`/teams/${club.id}`)}
                    className="flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    {club.logo_url ? (
                      <img src={club.logo_url} alt={club.name} className="w-10 h-10 rounded-lg object-contain shrink-0 bg-muted" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate text-foreground">{club.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] uppercase text-muted-foreground font-medium">
                          {club.role === 'creator' ? 'Creator' : 'Member'}
                        </span>
                        <span className={`text-[10px] uppercase font-medium ${
                          club.status === 'approved' ? 'text-green-600' :
                          club.status === 'pending' ? 'text-yellow-600' : 'text-destructive'
                        }`}>
                          {club.status}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* My Events Section */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3 px-1">
              <CalendarDays className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Registered Events</h2>
            </div>
            {myEvents.length === 0 ? (
              <div className="bg-card rounded-xl border border-border p-5 text-center">
                <p className="text-sm text-muted-foreground">You haven't registered for any events yet.</p>
              </div>
            ) : (
              <div className="bg-card rounded-xl border border-border overflow-hidden divide-y divide-border">
                {myEvents.map((event) => (
                  <div
                    key={event.id}
                    onClick={() => navigate(`/events/${event.id}`)}
                    className="flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <img
                      src={event.background_image_url}
                      alt={event.title}
                      className="w-12 h-12 rounded-lg object-cover shrink-0 bg-muted"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate text-foreground">{event.title}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <CalendarDays className="w-3 h-3" />
                          {event.date}
                        </span>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{event.address}</span>
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-4 bg-card rounded-xl border border-border hover:bg-destructive/5 hover:border-destructive/20 transition-colors text-destructive"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-medium">Log Out</span>
          </button>
        </div>
      </div>
    </>
  );
};

const ProfileRow = ({ icon, label, value, muted }: { icon: React.ReactNode; label: string; value: string; muted?: boolean }) => (
  <div className="flex items-center gap-3 px-4 py-3.5">
    <span className="text-muted-foreground shrink-0">{icon}</span>
    <span className="text-xs font-medium text-muted-foreground w-16 shrink-0">{label}</span>
    <span className={`text-sm flex-1 truncate ${muted ? 'text-muted-foreground italic' : 'text-foreground'}`}>{value}</span>
  </div>
);

export default Profile;
