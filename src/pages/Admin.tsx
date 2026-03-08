import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft } from 'lucide-react';
import { SEOHead } from '@/components/SEOHead';
import { AdminMemberApprovals } from '@/components/AdminMemberApprovals';
import { AdminTeamApprovals } from '@/components/AdminTeamApprovals';
import { AdminCollegeRequests } from '@/components/AdminCollegeRequests';

const Admin = () => {
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate('/auth');
      return;
    }

    const { data: roles, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id)
      .eq('role', 'admin')
      .single();

    if (error || !roles) {
      toast({
        title: 'Access Denied',
        description: 'You do not have admin privileges',
        variant: 'destructive',
      });
      navigate('/');
      return;
    }

    setIsAdmin(true);
    setLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white p-8">
      <SEOHead 
        title="Admin Dashboard"
        description="Manage colleges and clubs for your event platform"
      />
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate('/')} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to home
        </button>
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-normal text-[#1A1A1A] tracking-[-0.02em]">
            Admin Dashboard
          </h1>
          <Button onClick={handleSignOut} variant="outline">
            Sign Out
          </Button>
        </div>

        {/* College Requests */}
        <div className="mb-12">
          <AdminCollegeRequests />
        </div>

        {/* Club Approvals */}
        <div className="mb-12">
          <AdminTeamApprovals />
        </div>

        {/* Team Member Approvals */}
        <div className="mb-12">
          <AdminMemberApprovals />
        </div>
      </div>
    </div>
  );
};

export default Admin;