import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MemberApplication {
  id: string;
  team_id: string;
  user_id: string;
  linkedin_url: string;
  college_id_number: string;
  status: string;
  created_at: string;
  team_name: string;
  user_name: string;
  user_email: string;
}

export const AdminMemberApprovals = () => {
  const [applications, setApplications] = useState<MemberApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchApplications = async () => {
    const { data, error } = await supabase
      .from('team_members')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      setLoading(false);
      return;
    }

    // Get team names and user profiles
    const teamIds = [...new Set(data.map((d: any) => d.team_id))];
    const userIds = [...new Set(data.map((d: any) => d.user_id))];

    const [teamsRes, profilesRes] = await Promise.all([
      supabase.from('student_teams').select('id, name').in('id', teamIds),
      supabase.from('profiles').select('user_id, display_name').in('user_id', userIds),
    ]);

    const teamMap = Object.fromEntries((teamsRes.data || []).map((t) => [t.id, t.name]));
    const profileMap = Object.fromEntries((profilesRes.data || []).map((p) => [p.user_id, p.display_name || 'Unknown']));

    setApplications(
      data.map((d: any) => ({
        ...d,
        team_name: teamMap[d.team_id] || 'Unknown',
        user_name: profileMap[d.user_id] || 'Unknown',
        user_email: '',
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleAction = async (id: string, status: 'approved' | 'rejected', teamId: string) => {
    // If approving, check the 2-member limit
    if (status === 'approved') {
      const { count } = await supabase
        .from('team_members')
        .select('id', { count: 'exact', head: true })
        .eq('team_id', teamId)
        .eq('status', 'approved');

      if (count && count >= 2) {
        toast.error('This team already has 2 approved members');
        return;
      }
    }

    const { error } = await supabase
      .from('team_members')
      .update({ status })
      .eq('id', id);

    if (error) {
      toast.error('Failed to update: ' + error.message);
      return;
    }

    toast.success(`Application ${status}`);
    fetchApplications();
  };

  const statusColor = (status: string) => {
    if (status === 'approved') return 'bg-green-100 text-green-800';
    if (status === 'rejected') return 'bg-red-100 text-red-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading applications...</p>;

  return (
    <div>
      <h2 className="text-xl font-medium mb-4">Team Member Applications</h2>
      {applications.length === 0 ? (
        <p className="text-sm text-muted-foreground">No applications yet.</p>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div key={app.id} className="border border-foreground/20 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium text-sm">{app.user_name}</span>
                  <span className="text-muted-foreground text-sm"> → {app.team_name}</span>
                </div>
                <span className={`text-[11px] font-medium uppercase px-2 py-1 rounded ${statusColor(app.status)}`}>
                  {app.status}
                </span>
              </div>
              <div className="text-sm space-y-1">
                <p>
                  <span className="text-muted-foreground">LinkedIn: </span>
                  <a href={app.linkedin_url} target="_blank" rel="noopener noreferrer" className="underline">{app.linkedin_url}</a>
                </p>
                <p>
                  <span className="text-muted-foreground">College ID: </span>
                  {app.college_id_number}
                </p>
                <p className="text-muted-foreground text-xs">
                  Applied {new Date(app.created_at).toLocaleDateString()}
                </p>
              </div>
              {app.status === 'pending' && (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => handleAction(app.id, 'approved', app.team_id)}
                    className="px-3 py-1.5 text-[11px] font-medium uppercase bg-green-600 text-white hover:bg-green-700 transition-colors"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleAction(app.id, 'rejected', app.team_id)}
                    className="px-3 py-1.5 text-[11px] font-medium uppercase bg-red-600 text-white hover:bg-red-700 transition-colors"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
