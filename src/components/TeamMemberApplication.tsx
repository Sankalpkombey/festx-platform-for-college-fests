import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';

const applicationSchema = z.object({
  linkedinUrl: z.string().url('Please enter a valid LinkedIn URL').refine(
    (url) => url.includes('linkedin.com'), 'Must be a LinkedIn URL'
  ),
  collegeIdNumber: z.string().trim().min(1, 'College ID is required').max(50, 'College ID must be less than 50 characters'),
});

interface TeamOption {
  id: string;
  name: string;
}

interface ExistingApplication {
  id: string;
  team_id: string;
  status: string;
  linkedin_url: string;
  college_id_number: string;
}

export const TeamMemberApplication = ({ userId }: { userId: string }) => {
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [collegeIdNumber, setCollegeIdNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [applications, setApplications] = useState<(ExistingApplication & { team_name?: string })[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const [teamsRes, appsRes] = await Promise.all([
        supabase.from('student_teams').select('id, name').order('name'),
        supabase.from('team_members').select('id, team_id, status, linkedin_url, college_id_number').eq('user_id', userId),
      ]);
      if (teamsRes.data) setTeams(teamsRes.data);
      if (appsRes.data) {
        // Enrich with team names
        const enriched = appsRes.data.map((app: any) => ({
          ...app,
          team_name: teamsRes.data?.find((t) => t.id === app.team_id)?.name || 'Unknown',
        }));
        setApplications(enriched);
      }
    };
    fetchData();
  }, [userId]);

  const handleSubmit = async () => {
    if (!selectedTeamId) {
      toast.error('Please select a team');
      return;
    }

    // Check if already applied to this team
    if (applications.some((a) => a.team_id === selectedTeamId)) {
      toast.error('You have already applied to this team');
      return;
    }

    // Check if team already has 2 approved members
    const { count } = await supabase
      .from('team_members')
      .select('id', { count: 'exact', head: true })
      .eq('team_id', selectedTeamId)
      .eq('status', 'approved');

    if (count && count >= 2) {
      toast.error('This team already has 2 approved members');
      return;
    }

    const result = applicationSchema.safeParse({ linkedinUrl, collegeIdNumber });
    if (!result.success) {
      toast.error(result.error.errors[0].message);
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('team_members').insert({
        team_id: selectedTeamId,
        user_id: userId,
        linkedin_url: linkedinUrl.trim(),
        college_id_number: collegeIdNumber.trim(),
      });

      if (error) throw error;

      toast.success('Application submitted! An admin will review it.');
      setLinkedinUrl('');
      setCollegeIdNumber('');
      setSelectedTeamId('');

      // Refresh applications
      const { data } = await supabase.from('team_members').select('id, team_id, status, linkedin_url, college_id_number').eq('user_id', userId);
      if (data) {
        setApplications(data.map((app: any) => ({
          ...app,
          team_name: teams.find((t) => t.id === app.team_id)?.name || 'Unknown',
        })));
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit application');
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusColor = (status: string) => {
    if (status === 'approved') return 'bg-green-100 text-green-800';
    if (status === 'rejected') return 'bg-red-100 text-red-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  return (
    <div className="space-y-8">
      {/* Existing Applications */}
      {applications.length > 0 && (
        <div>
          <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-3">Your Applications</h3>
          <div className="space-y-2">
            {applications.map((app) => (
              <div key={app.id} className="flex items-center justify-between border border-foreground/20 px-4 py-3">
                <span className="text-sm font-medium">{app.team_name}</span>
                <span className={`text-[11px] font-medium uppercase px-2 py-1 rounded ${statusColor(app.status)}`}>
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Application Form */}
      <div>
        <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-3">Apply to a Team</h3>
        <p className="text-sm text-muted-foreground mb-4">
          To create events, you must be an approved member of a student team (max 2 per team). Submit your credentials for admin review.
        </p>
        <div className="space-y-3">
          <select
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="w-full px-3 py-2.5 text-sm border border-foreground/20 focus:outline-none bg-background appearance-none cursor-pointer"
          >
            <option value="">Select a team</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <input
            type="url"
            placeholder="LinkedIn profile URL"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            className="w-full px-3 py-2.5 text-sm border border-foreground/20 focus:outline-none bg-background placeholder:text-muted-foreground"
          />
          <input
            type="text"
            placeholder="College ID number"
            value={collegeIdNumber}
            onChange={(e) => setCollegeIdNumber(e.target.value)}
            className="w-full px-3 py-2.5 text-sm border border-foreground/20 focus:outline-none bg-background placeholder:text-muted-foreground"
          />
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full px-4 py-3 text-[13px] font-medium uppercase tracking-wider bg-foreground text-background hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </div>
    </div>
  );
};
