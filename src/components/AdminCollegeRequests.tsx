import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface CollegeRequest {
  id: string;
  name: string;
  city: string | null;
  state: string | null;
  website_url: string | null;
  logo_url: string | null;
  college_id_number: string | null;
  college_email: string | null;
  linkedin_url: string | null;
  designation: string | null;
  created_at: string;
  profiles: { display_name: string | null } | null;
}

export const AdminCollegeRequests = () => {
  const [requests, setRequests] = useState<CollegeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchRequests = async () => {
    const { data, error } = await supabase
      .from('college_requests' as any)
      .select('id, name, city, state, website_url, logo_url, college_id_number, college_email, linkedin_url, designation, created_at, requested_by')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      setLoading(false);
      return;
    }

    if (data && data.length > 0) {
      const userIds = (data as any[]).map((r) => r.requested_by).filter(Boolean);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name')
        .in('user_id', userIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);
      setRequests(
        (data as any[]).map((r) => ({
          ...r,
          profiles: profileMap.get(r.requested_by) || null,
        }))
      );
    } else {
      setRequests([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleApprove = async (req: CollegeRequest) => {
    const { error: insertError } = await supabase.from('colleges').insert({
      name: req.name,
      city: req.city,
      state: req.state,
      website_url: req.website_url,
      logo_url: req.logo_url,
    });

    if (insertError) {
      toast({ title: 'Error creating college', description: insertError.message, variant: 'destructive' });
      return;
    }

    const { error } = await supabase
      .from('college_requests' as any)
      .update({ status: 'approved' })
      .eq('id', req.id);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: `${req.name} approved and added!` });
      fetchRequests();
    }
  };

  const handleReject = async (id: string) => {
    const { error } = await supabase
      .from('college_requests' as any)
      .update({ status: 'rejected' })
      .eq('id', id);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Request rejected' });
      fetchRequests();
    }
  };

  if (loading) return <p className="text-muted-foreground">Loading college requests...</p>;
  if (requests.length === 0) return <p className="text-muted-foreground text-sm">No pending college requests.</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-medium">Pending College Requests</h2>
      {requests.map((req) => (
        <div key={req.id} className="border border-foreground/20 p-4 space-y-3">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <h3 className="font-medium text-lg">{req.name}</h3>
              {(req.city || req.state) && (
                <p className="text-sm text-muted-foreground">{[req.city, req.state].filter(Boolean).join(', ')}</p>
              )}
              {req.website_url && (
                <a href={req.website_url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline block">{req.website_url}</a>
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              <Button size="sm" onClick={() => handleApprove(req)}>Approve</Button>
              <Button size="sm" variant="destructive" onClick={() => handleReject(req.id)}>Reject</Button>
            </div>
          </div>

          {/* Credentials */}
          <div className="bg-muted/50 border border-foreground/10 p-3 space-y-1 text-sm">
            <p className="text-xs font-medium uppercase text-muted-foreground mb-2">Requester Credentials</p>
            {req.profiles?.display_name && <p><span className="text-muted-foreground">Name:</span> {req.profiles.display_name}</p>}
            {req.designation && <p><span className="text-muted-foreground">Designation:</span> {req.designation}</p>}
            {req.college_id_number && <p><span className="text-muted-foreground">College ID:</span> {req.college_id_number}</p>}
            {req.college_email && <p><span className="text-muted-foreground">College Email:</span> {req.college_email}</p>}
            {req.linkedin_url && (
              <p>
                <span className="text-muted-foreground">LinkedIn:</span>{' '}
                <a href={req.linkedin_url} target="_blank" rel="noopener noreferrer" className="underline">{req.linkedin_url}</a>
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
