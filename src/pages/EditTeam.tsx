import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft, Save } from 'lucide-react';
import { LogoUpload } from '@/components/LogoUpload';

const EditTeam = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    about: '',
    instagram_url: '',
    website_url: '',
    logo_url: '',
    contact_email: '',
  });

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/auth'); return; }

      const { data: team } = await supabase
        .from('student_teams')
        .select('*')
        .eq('id', id)
        .single();

      if (!team) { navigate('/'); return; }

      // Check if user is creator, admin, or approved member
      if (team.created_by !== user.id) {
        const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
        if (!isAdmin) {
          const { data: membership } = await supabase
            .from('team_members')
            .select('id')
            .eq('team_id', id)
            .eq('user_id', user.id)
            .eq('status', 'approved')
            .maybeSingle();
          if (!membership) {
            toast({ title: 'Unauthorized', description: 'You do not have permission to edit this team.', variant: 'destructive' });
            navigate(`/teams/${id}`);
            return;
          }
        }
      }

      setAuthorized(true);
      setForm({
        name: team.name || '',
        description: team.description || '',
        about: (team as any).about || '',
        instagram_url: team.instagram_url || '',
        website_url: team.website_url || '',
        logo_url: team.logo_url || '',
        contact_email: (team as any).contact_email || '',
      });
      setLoading(false);
    };
    if (id) load();
  }, [id, navigate]);

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Name is required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from('student_teams')
      .update({
        name: form.name.trim(),
        description: form.description.trim() || null,
        about: form.about.trim() || null,
        instagram_url: form.instagram_url.trim() || null,
        website_url: form.website_url.trim() || null,
        logo_url: form.logo_url.trim() || null,
        contact_email: form.contact_email.trim() || null,
      } as any)
      .eq('id', id);

    setSaving(false);
    if (error) {
      toast({ title: 'Error saving', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Team updated successfully' });
      navigate(`/teams/${id}`);
    }
  };

  if (loading) return <div className="min-h-screen bg-background"><Navbar /><div className="flex h-screen items-center justify-center">Loading...</div></div>;
  if (!authorized) return null;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={`Edit ${form.name}`} description="Edit your student team page" />
      <Navbar />
      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate(`/teams/${id}`)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to team
          </button>

          <h1 className="text-3xl font-medium mb-8">Edit Team Page</h1>

          <div className="space-y-6">
            <div>
              <Label htmlFor="name">Team Name *</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" />
            </div>

            <div>
              <Label htmlFor="description">Short Description</Label>
              <Textarea id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="mt-1" placeholder="A brief tagline about your team..." />
            </div>

            <div>
              <Label htmlFor="about">About (detailed)</Label>
              <Textarea id="about" value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} rows={8} className="mt-1" placeholder="Tell people what your club is about, your mission, activities, achievements..." />
            </div>

            <div>
              <Label>Club Logo</Label>
              <div className="mt-1">
                <LogoUpload logoUrl={form.logo_url} onLogoChange={(url) => setForm({ ...form, logo_url: url })} />
              </div>
            </div>

            <div>
              <Label htmlFor="instagram_url">Instagram URL</Label>
              <Input id="instagram_url" value={form.instagram_url} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} className="mt-1" placeholder="https://instagram.com/..." />
            </div>

            <div>
              <Label htmlFor="contact_email">Contact Email</Label>
              <Input id="contact_email" type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} className="mt-1" placeholder="club@example.com" />
            </div>

            <div>
              <Label htmlFor="website_url">Website URL</Label>
              <Input id="website_url" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} className="mt-1" placeholder="https://..." />
            </div>

            <Button onClick={handleSave} disabled={saving} className="w-full">
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default EditTeam;
