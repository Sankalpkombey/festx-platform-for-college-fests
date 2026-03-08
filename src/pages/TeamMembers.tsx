import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Trash2, UserPlus, X, Search } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface TeamMemberRow {
  id: string;
  user_id: string;
  linkedin_url: string;
  college_id_number: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  profile?: {
    display_name: string | null;
    bio: string | null;
  };
}

interface ProfileResult {
  user_id: string;
  display_name: string | null;
  bio: string | null;
}

const TeamMembers = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ProfileResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        navigate('/auth');
        return;
      }

      const [{ data: team }, { data: teamMembers, error: membersError }] = await Promise.all([
        supabase.from('student_teams').select('id, name, created_by').eq('id', id).single(),
        supabase
          .from('team_members')
          .select('id, user_id, linkedin_url, college_id_number, status, created_at')
          .eq('team_id', id)
          .order('created_at', { ascending: false }),
      ]);

      if (!team) {
        navigate('/teams');
        return;
      }

      let canManage = team.created_by === user.id;
      if (!canManage) {
        const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
        canManage = !!isAdmin;
      }

      if (!canManage) {
        toast({
          title: 'Unauthorized',
          description: 'Only the team creator can manage members.',
          variant: 'destructive',
        });
        navigate(`/teams/${id}`);
        return;
      }

      setTeamName(team.name);

      if (!membersError && teamMembers) {
        const userIds = teamMembers.map((m) => m.user_id);
        const { data: profiles } = userIds.length
          ? await supabase.from('profiles').select('user_id, display_name, bio').in('user_id', userIds)
          : { data: [] as ProfileResult[] };

        const profileMap = new Map((profiles || []).map((p) => [p.user_id, p]));

        setMembers(
          teamMembers.map((m) => ({
            ...m,
            status: m.status as 'pending' | 'approved' | 'rejected',
            profile: profileMap.get(m.user_id)
              ? {
                  display_name: profileMap.get(m.user_id)?.display_name ?? null,
                  bio: profileMap.get(m.user_id)?.bio ?? null,
                }
              : undefined,
          }))
        );
      }

      setLoading(false);
    };

    if (id) load();
  }, [id, navigate]);

  // Debounced search
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timeout = setTimeout(async () => {
      setSearching(true);
      const existingUserIds = members.map((m) => m.user_id);

      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, display_name, bio')
        .ilike('display_name', `%${searchQuery.trim()}%`)
        .limit(10);

      if (!error && data) {
        setSearchResults(data.filter((p) => !existingUserIds.includes(p.user_id)));
      }
      setSearching(false);
    }, 400);

    return () => clearTimeout(timeout);
  }, [searchQuery, members]);

  const addMember = useCallback(async (profile: ProfileResult) => {
    const approvedCount = members.filter((m) => m.status === 'approved').length;
    if (approvedCount >= 2) {
      toast({
        title: 'Limit reached',
        description: 'This team already has 2 approved members.',
        variant: 'destructive',
      });
      return;
    }

    setAdding(profile.user_id);

    const { data, error } = await supabase
      .from('team_members')
      .insert({
        team_id: id!,
        user_id: profile.user_id,
        status: 'approved',
        linkedin_url: 'N/A',
        college_id_number: 'N/A',
      })
      .select('id, user_id, linkedin_url, college_id_number, status, created_at')
      .single();

    setAdding(null);

    if (error) {
      toast({
        title: 'Failed to add member',
        description: error.message,
        variant: 'destructive',
      });
      return;
    }

    if (data) {
      setMembers((prev) => [
        {
          ...data,
          status: data.status as 'pending' | 'approved' | 'rejected',
          profile: { display_name: profile.display_name, bio: profile.bio },
        },
        ...prev,
      ]);
      setSearchQuery('');
      setSearchResults([]);
      toast({ title: `${profile.display_name || 'Member'} added to team` });
    }
  }, [id, members]);

  const updateStatus = async (memberId: string, status: 'approved' | 'rejected') => {
    if (status === 'approved') {
      const approvedCount = members.filter((m) => m.status === 'approved').length;
      const target = members.find((m) => m.id === memberId);
      if (approvedCount >= 2 && target?.status !== 'approved') {
        toast({
          title: 'Limit reached',
          description: 'This team already has 2 approved members.',
          variant: 'destructive',
        });
        return;
      }
    }

    const { error } = await supabase.from('team_members').update({ status }).eq('id', memberId).eq('team_id', id);

    if (error) {
      toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
      return;
    }

    setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, status } : m)));
    toast({ title: `Member ${status}` });
  };

  const removeMember = async (memberId: string) => {
    const { error } = await supabase.from('team_members').delete().eq('id', memberId).eq('team_id', id);

    if (error) {
      toast({ title: 'Remove failed', description: error.message, variant: 'destructive' });
      return;
    }

    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    toast({ title: 'Member removed' });
  };

  const renderMembers = (status: 'pending' | 'approved' | 'rejected', title: string) => {
    const list = members.filter((m) => m.status === status);

    return (
      <div className="space-y-3">
        <h2 className="text-xl font-medium">{title}</h2>
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">No {status} members.</p>
        ) : (
          list.map((member) => (
            <div key={member.id} className="border border-border p-4 space-y-2">
              <p className="font-medium">{member.profile?.display_name || 'Unknown member'}</p>
              {member.profile?.bio && <p className="text-sm text-muted-foreground">{member.profile.bio}</p>}
              {member.college_id_number !== 'N/A' && (
                <p className="text-sm text-muted-foreground">College ID: {member.college_id_number}</p>
              )}
              {member.linkedin_url !== 'N/A' && (
                <a
                  href={member.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm underline text-muted-foreground"
                >
                  LinkedIn profile
                </a>
              )}

              {status === 'pending' && (
                <div className="flex gap-2 pt-2">
                  <Button size="sm" onClick={() => updateStatus(member.id, 'approved')}>
                    <Check className="w-4 h-4" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => updateStatus(member.id, 'rejected')}>
                    <X className="w-4 h-4" /> Reject
                  </Button>
                </div>
              )}

              {(status === 'approved' || status === 'rejected') && (
                <div className="flex gap-2 pt-2">
                  <Button size="sm" variant="destructive" onClick={() => removeMember(member.id)}>
                    <Trash2 className="w-4 h-4" /> Remove
                  </Button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex h-screen items-center justify-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={`${teamName} Members`} description={`Manage core members for ${teamName}`} />
      <Navbar />

      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-3xl mx-auto space-y-8">
          <button onClick={() => navigate(`/teams/${id}`)} className="text-sm underline text-muted-foreground">
            ← Back to team page
          </button>

          <div>
            <h1 className="text-3xl md:text-4xl font-medium flex items-center gap-2">
              <UserPlus className="w-6 h-6" /> Add Members
            </h1>
            <p className="text-muted-foreground mt-2">Search and add core members to your team.</p>
          </div>

          {/* Search & Add */}
          <div className="space-y-3">
            <h2 className="text-xl font-medium">Search Users</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {searching && <p className="text-sm text-muted-foreground">Searching...</p>}

            {searchResults.length > 0 && (
              <div className="border border-border divide-y divide-border">
                {searchResults.map((profile) => (
                  <div key={profile.user_id} className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{profile.display_name || 'Unnamed user'}</p>
                      {profile.bio && (
                        <p className="text-sm text-muted-foreground truncate">{profile.bio}</p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      onClick={() => addMember(profile)}
                      disabled={adding === profile.user_id}
                    >
                      {adding === profile.user_id ? 'Adding...' : 'Add'}
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {searchQuery.trim().length >= 2 && !searching && searchResults.length === 0 && (
              <p className="text-sm text-muted-foreground">No users found.</p>
            )}
          </div>

          {renderMembers('pending', 'Pending Requests')}
          {renderMembers('approved', 'Core Members')}
          {renderMembers('rejected', 'Rejected Requests')}
        </div>
      </section>
    </div>
  );
};

export default TeamMembers;
