import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { SEOHead } from '@/components/SEOHead';

interface College {
  id: string;
  name: string;
}

interface ProfileData {
  display_name: string | null;
  phone: string | null;
  bio: string | null;
  college_id: string | null;
}

const Profile = () => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileData>({ display_name: null, phone: null, bio: null, college_id: null });
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('display_name, phone, bio, college_id')
      .eq('user_id', user.id)
      .maybeSingle();
    if (data) setProfile(data);
    setLoading(false);
  };

  const fetchColleges = async () => {
    const { data } = await supabase.from('colleges').select('id, name').order('name');
    if (data) setColleges(data);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: profile.display_name,
        phone: profile.phone,
        bio: profile.bio,
        college_id: profile.college_id,
      })
      .eq('user_id', user.id);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Profile updated', description: 'Your profile has been saved.' });
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-32 pb-20 px-4 md:px-8 text-center">Loading...</div>
      </div>
    );
  }

  return (
    <>
      <SEOHead title="My Profile" description="View and edit your profile" />
      <link href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-32 pb-20 px-4 md:px-8 max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-medium leading-tight mb-8">My Profile</h1>

          <div className="space-y-6">
            {/* Email (read-only) */}
            <div>
              <label className="block text-[11px] font-medium uppercase mb-2">Email</label>
              <div className="w-full h-[50px] px-4 flex items-center border border-[#1A1A1A] bg-gray-50 text-sm text-gray-500">
                {user?.email}
              </div>
            </div>

            {/* Display Name */}
            <div>
              <label className="block text-[11px] font-medium uppercase mb-2">Display Name</label>
              <input
                type="text"
                value={profile.display_name || ''}
                onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
                className="w-full h-[50px] px-4 border border-[#1A1A1A] text-sm focus:outline-none focus:border-[#FA76FF] transition-colors"
                placeholder="Your name"
                maxLength={100}
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-[11px] font-medium uppercase mb-2">Phone Number</label>
              <input
                type="tel"
                value={profile.phone || ''}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full h-[50px] px-4 border border-[#1A1A1A] text-sm focus:outline-none focus:border-[#FA76FF] transition-colors"
                placeholder="+91 98765 43210"
                maxLength={20}
              />
            </div>

            {/* College */}
            <div>
              <label className="block text-[11px] font-medium uppercase mb-2">College</label>
              <select
                value={profile.college_id || ''}
                onChange={(e) => setProfile({ ...profile, college_id: e.target.value || null })}
                className="w-full h-[50px] px-4 border border-[#1A1A1A] text-sm bg-white focus:outline-none focus:border-[#FA76FF] transition-colors"
              >
                <option value="">Select college</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Bio */}
            <div>
              <label className="block text-[11px] font-medium uppercase mb-2">Bio</label>
              <textarea
                value={profile.bio || ''}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className="w-full min-h-[120px] px-4 py-3 border border-[#1A1A1A] text-sm focus:outline-none focus:border-[#FA76FF] transition-colors resize-none"
                placeholder="Tell organizers a bit about yourself..."
                maxLength={500}
              />
            </div>

            {/* Save */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="group relative overflow-hidden bg-[#1A1A1A] text-white h-[50px] px-8 text-[13px] font-medium uppercase border border-[#1A1A1A] transition-all duration-300 hover:bg-[#FA76FF] hover:border-[#FA76FF] hover:text-black disabled:opacity-50"
            >
              {saving ? 'SAVING...' : 'SAVE PROFILE'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Profile;
