import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, XCircle, Clock } from 'lucide-react';

type StatusFilter = 'pending' | 'approved' | 'rejected';

interface CollegeRequest {
  id: string;
  name: string;
  city: string | null;
  state: string | null;
  status: string;
  website_url: string | null;
  logo_url: string | null;
  college_id_number: string | null;
  college_email: string | null;
  linkedin_url: string | null;
  designation: string | null;
  created_at: string;
  profiles: { display_name: string | null } | null;
}

const STATUS_CONFIG: Record<StatusFilter, { label: string; icon: typeof Clock; color: string }> = {
  pending: { label: 'Pending', icon: Clock, color: 'text-yellow-600 border-yellow-600' },
  approved: { label: 'Approved', icon: CheckCircle, color: 'text-green-600 border-green-600' },
  rejected: { label: 'Rejected', icon: XCircle, color: 'text-destructive border-destructive' },
};

export const AdminCollegeRequests = () => {
  const [requests, setRequests] = useState<CollegeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>('pending');
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const { toast } = useToast();

  const fetchRequests = async (status: StatusFilter) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('college_requests' as any)
      .select('id, name, city, state, status, website_url, logo_url, college_id_number, college_email, linkedin_url, designation, created_at, requested_by')
      .eq('status', status)
      .order('created_at', { ascending: status === 'pending' });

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

  const fetchCounts = async () => {
    const statuses: StatusFilter[] = ['pending', 'approved', 'rejected'];
    const results = await Promise.all(
      statuses.map((s) =>
        supabase
          .from('college_requests' as any)
          .select('id', { count: 'exact', head: true })
          .eq('status', s)
      )
    );
    setCounts({
      pending: results[0].count ?? 0,
      approved: results[1].count ?? 0,
      rejected: results[2].count ?? 0,
    });
  };

  useEffect(() => {
    fetchRequests(filter);
    fetchCounts();
  }, [filter]);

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
      fetchRequests(filter);
      fetchCounts();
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
      fetchRequests(filter);
      fetchCounts();
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-medium">College Requests</h2>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(Object.keys(STATUS_CONFIG) as StatusFilter[]).map((status) => {
          const config = STATUS_CONFIG[status];
          const Icon = config.icon;
          const isActive = filter === status;
          return (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium uppercase border transition-colors ${
                isActive
                  ? `${config.color} bg-background`
                  : 'text-muted-foreground border-foreground/10 hover:border-foreground/30'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {config.label}
              <span className={`ml-1 text-[10px] ${isActive ? '' : 'text-muted-foreground'}`}>
                ({counts[status]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Requests List */}
      {loading ? (
        <p className="text-muted-foreground text-sm">Loading...</p>
      ) : requests.length === 0 ? (
        <p className="text-muted-foreground text-sm">No {filter} college requests.</p>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req.id} className="border border-foreground/20 p-4 space-y-3">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-lg">{req.name}</h3>
                    {req.logo_url && (
                      <img src={req.logo_url} alt="" className="w-6 h-6 object-contain" />
                    )}
                  </div>
                  {(req.city || req.state) && (
                    <p className="text-sm text-muted-foreground">{[req.city, req.state].filter(Boolean).join(', ')}</p>
                  )}
                  {req.website_url && (
                    <a href={req.website_url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline block">{req.website_url}</a>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Submitted {new Date(req.created_at).toLocaleDateString()}
                  </p>
                </div>
                {filter === 'pending' && (
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" onClick={() => handleApprove(req)}>Approve</Button>
                    <Button size="sm" variant="destructive" onClick={() => handleReject(req.id)}>Reject</Button>
                  </div>
                )}
                {filter !== 'pending' && (
                  <span className={`text-xs font-medium uppercase px-2 py-1 border ${STATUS_CONFIG[filter].color}`}>
                    {filter}
                  </span>
                )}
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
      )}
    </div>
  );
};