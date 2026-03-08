import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface PendingTeam {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  colleges: { name: string } | null;
  profiles: { display_name: string | null } | null;
}

export const AdminTeamApprovals = () => {
  const [teams, setTeams] = useState<PendingTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchPending = async () => {
    const { data, error } = await supabase
      .from('student_teams')
      .select('id, name, description, created_at, created_by, colleges(name)')
      .eq('status', 'pending' as any)
      .order('created_at', { ascending: true });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      setLoading(false);
      return;
    }

    // Fetch creator profiles
    if (data && data.length > 0) {
      const creatorIds = data.map((t: any) => t.created_by).filter(Boolean);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name')
        .in('user_id', creatorIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);
      setTeams(
        data.map((t: any) => ({
          ...t,
          profiles: profileMap.get(t.created_by) || null,
        }))
      );
    } else {
      setTeams([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchPending(); }, []);

  const updateStatus = async (teamId: string, status: 'approved' | 'rejected') => {
    const { error } = await supabase
      .from('student_teams')
      .update({ status } as any)
      .eq('id', teamId);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: `Club ${status}` });
      fetchPending();
    }
  };

  if (loading) return <p className="text-muted-foreground">Loading pending clubs...</p>;
  if (teams.length === 0) return <p className="text-muted-foreground text-sm">No pending club approvals.</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-medium">Pending Club Approvals</h2>
      {teams.map((team) => (
        <div key={team.id} className="border border-foreground/20 p-4 space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-medium">{team.name}</h3>
              {team.colleges?.name && <p className="text-sm text-muted-foreground">{team.colleges.name}</p>}
              {team.profiles?.display_name && <p className="text-xs text-muted-foreground">by {team.profiles.display_name}</p>}
              {team.description && <p className="text-sm text-muted-foreground mt-1">{team.description}</p>}
            </div>
            <div className="flex gap-2 shrink-0">
              <Button size="sm" onClick={() => updateStatus(team.id, 'approved')}>Approve</Button>
              <Button size="sm" variant="destructive" onClick={() => updateStatus(team.id, 'rejected')}>Reject</Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
