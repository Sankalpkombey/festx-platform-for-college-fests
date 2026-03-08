import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from '@/components/Navbar';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { SEOHead } from '@/components/SEOHead';
import { Pencil, Users, Mail, Phone, GraduationCap, FileText, LogOut, CalendarDays, MapPin, ChevronRight, KeyRound, Shield, Link2, Share2 } from 'lucide-react';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { ProfileEditForm } from '@/components/profile/ProfileEditForm';
import { SettingsSection, SettingsRow } from '@/components/profile/SettingsSection';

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
  const [changingPassword, setChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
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
    const events: MyEvent[] = (regs || []).map((r: any) => r.events).filter(Boolean);
    setMyEvents(events);
  };

  const fetchMyClubs = async () => {
    if (!user) return;
    const { data: created } = await supabase.from('student_teams').select('id, name, logo_url, status').eq('created_by', user.id);
    const { data: memberships } = await supabase.from('team_members').select('team_id, status, student_teams(id, name, logo_url)').eq('user_id', user.id);
    const clubs: MyClub[] = [];
    const seen = new Set<string>();
    (created || []).forEach((t: any) => { seen.add(t.id); clubs.push({ id: t.id, name: t.name, logo_url: t.logo_url, role: 'creator', status: t.status }); });
    (memberships || []).forEach((m: any) => { const team = m.student_teams; if (team && !seen.has(team.id)) { seen.add(team.id); clubs.push({ id: team.id, name: team.name, logo_url: team.logo_url, role: 'member', status: m.status }); } });
    setMyClubs(clubs);
  };

  const fetchProfile = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase.from('profiles').select('display_name, phone, bio, college_id, avatar_url').eq('user_id', user.id).maybeSingle();
    if (data) { setProfile(data as ProfileData); setDraft(data as ProfileData); }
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
    if (!validTypes.includes(file.type)) { toast({ title: 'Invalid file type', description: 'Please upload a JPG, PNG, or WebP image', variant: 'destructive' }); return; }
    if (file.size > 2 * 1024 * 1024) { toast({ title: 'File too large', description: 'Image must be less than 2MB', variant: 'destructive' }); return; }
    setUploading(true);
    const ext = file.name.split('.').pop();
    const fileName = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file, { upsert: true });
    if (uploadError) { toast({ title: 'Upload failed', description: uploadError.message, variant: 'destructive' }); setUploading(false); return; }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName);
    await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('user_id', user.id);
    setProfile((p) => ({ ...p, avatar_url: publicUrl }));
    setDraft((d) => ({ ...d, avatar_url: publicUrl }));
    setUploading(false);
    toast({ title: 'Photo updated' });
  };

  const startEditing = () => { setDraft({ ...profile }); setEditing(true); };
  const cancelEditing = () => { setDraft({ ...profile }); setEditing(false); };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ display_name: draft.display_name, phone: draft.phone, bio: draft.bio, college_id: draft.college_id }).eq('user_id', user.id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); }
    else { setProfile({ ...draft }); setEditing(false); toast({ title: 'Profile updated' }); }
    setSaving(false);
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) { toast({ title: 'Password too short', description: 'Must be at least 6 characters', variant: 'destructive' }); return; }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); }
    else { toast({ title: 'Password updated successfully' }); setChangingPassword(false); setNewPassword(''); }
  };

  const handleShareProfile = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    toast({ title: 'Profile link copied to clipboard' });
  };

  const handleLogout = async () => { await supabase.auth.signOut(); navigate('/'); };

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
      <div className="min-h-screen bg-muted/30">
        <Navbar />
        <div className="pt-28 pb-20 px-4 md:px-8 max-w-lg mx-auto">

          {/* Profile Header */}
          <div className="flex flex-col items-center text-center mb-8">
            <ProfileAvatar
              avatarUrl={profile.avatar_url}
              initials={initials}
              uploading={uploading}
              onUpload={handleAvatarUpload}
            />
            <h1 className="text-xl font-semibold text-foreground mt-4">
              {profile.display_name || 'Unnamed User'}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">{user?.email}</p>
            {collegeName && (
              <div className="flex items-center gap-1.5 mt-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">{collegeName}</p>
              </div>
            )}
            {profile.bio && !editing && (
              <p className="text-sm text-muted-foreground mt-3 max-w-sm line-clamp-2">{profile.bio}</p>
            )}

            {!editing && (
              <button
                onClick={startEditing}
                className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity shadow-sm"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit Profile
              </button>
            )}
          </div>

          {/* Edit Form */}
          {editing && (
            <ProfileEditForm
              draft={draft}
              setDraft={setDraft}
              colleges={colleges}
              saving={saving}
              onSave={handleSave}
              onCancel={cancelEditing}
            />
          )}

          {/* Profile Details */}
          {!editing && (
            <SettingsSection title="Profile Details">
              <SettingsRow icon={Mail} label="Email" description={user?.email || ''} onClick={() => {}} />
              <SettingsRow icon={Phone} label="Phone" description={profile.phone || 'Not set'} onClick={startEditing} />
              <SettingsRow icon={GraduationCap} label="College" description={collegeName || 'Not selected'} onClick={startEditing} />
              {profile.bio && (
                <SettingsRow icon={FileText} label="Bio" description={profile.bio.slice(0, 60) + (profile.bio.length > 60 ? '...' : '')} onClick={startEditing} />
              )}
            </SettingsSection>
          )}

          {/* Account & Security */}
          <SettingsSection title="Account & Security">
            <SettingsRow icon={KeyRound} label="Change Password" description="Update your account password" onClick={() => setChangingPassword(!changingPassword)} />
            <SettingsRow icon={Share2} label="Share Profile" description="Copy your profile link" onClick={handleShareProfile} />
          </SettingsSection>

          {/* Change Password Form */}
          {changingPassword && (
            <div className="mb-5 bg-card rounded-2xl border border-border p-5 shadow-sm space-y-3">
              <label className="block text-[11px] font-medium text-muted-foreground uppercase tracking-wide">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-input text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring/50 transition-all"
                placeholder="Enter new password (min 6 chars)"
                minLength={6}
              />
              <div className="flex gap-2 justify-end">
                <button onClick={() => { setChangingPassword(false); setNewPassword(''); }} className="px-4 py-2 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:bg-muted transition-colors">
                  Cancel
                </button>
                <button onClick={handleChangePassword} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity">
                  Update Password
                </button>
              </div>
            </div>
          )}

          {/* My Clubs */}
          {myClubs.length > 0 && (
            <div className="mb-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">My Clubs</p>
              <div className="bg-card rounded-2xl border border-border overflow-hidden divide-y divide-border shadow-sm">
                {myClubs.map((club) => (
                  <div
                    key={club.id}
                    onClick={() => navigate(`/teams/${club.id}`)}
                    className="flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    {club.logo_url ? (
                      <img src={club.logo_url} alt={club.name} className="w-10 h-10 rounded-xl object-contain shrink-0 bg-muted" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate text-foreground">{club.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] uppercase text-muted-foreground font-medium">{club.role === 'creator' ? 'Creator' : 'Member'}</span>
                        <span className={`text-[10px] uppercase font-medium ${club.status === 'approved' ? 'text-green-600' : club.status === 'pending' ? 'text-yellow-600' : 'text-destructive'}`}>{club.status}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Registered Events */}
          {myEvents.length > 0 && (
            <div className="mb-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">Registered Events</p>
              <div className="bg-card rounded-2xl border border-border overflow-hidden divide-y divide-border shadow-sm">
                {myEvents.map((event) => (
                  <div
                    key={event.id}
                    onClick={() => navigate(`/events/${event.id}`)}
                    className="flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <img src={event.background_image_url} alt={event.title} className="w-11 h-11 rounded-xl object-cover shrink-0 bg-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate text-foreground">{event.title}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <CalendarDays className="w-3 h-3" />{event.date}
                        </span>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" /><span className="truncate">{event.address}</span>
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Logout */}
          <SettingsSection>
            <SettingsRow icon={LogOut} label="Log Out" description="Sign out of your account" onClick={handleLogout} destructive />
          </SettingsSection>
        </div>
      </div>
    </>
  );
};

export default Profile;
