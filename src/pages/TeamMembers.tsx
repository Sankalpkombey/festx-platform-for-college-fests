import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, UserPlus, X } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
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

const TeamMembers = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [loading, setLoading] = useState(true);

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
          : { data: [] as Array<{ user_id: string; display_name: string | null; bio: string | null }> };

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
      toast({
        title: 'Update failed',
        description: error.message,
        variant: 'destructive',
      });
      return;
    }

    setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, status } : m)));
    toast({ title: `Member ${status}` });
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
              <p className="text-sm text-muted-foreground">College ID: {member.college_id_number}</p>
              <a
                href={member.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm underline text-muted-foreground"
              >
                LinkedIn profile
              </a>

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
            <p className="text-muted-foreground mt-2">Approve or reject member requests for your team.</p>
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
