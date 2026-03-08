import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft } from 'lucide-react';
import { LogoUpload } from '@/components/LogoUpload';

interface College {
  id: string;
  name: string;
}

const CreateTeam = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    college_id: searchParams.get('college') || '',
    description: '',
    logo_url: '',
    instagram_url: '',
    website_url: '',
    contact_email: '',
  });

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/auth'); return; }

      const { data } = await supabase.from('colleges').select('id, name').order('name');
      if (data) setColleges(data);
      setLoading(false);
    };
    init();
  }, [navigate]);

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Team name is required', variant: 'destructive' });
      return;
    }
    if (!form.college_id) {
      toast({ title: 'Please select a college', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate('/auth'); return; }

    const { error } = await supabase.from('student_teams').insert({
      name: form.name.trim(),
      college_id: form.college_id,
      description: form.description.trim() || null,
      logo_url: form.logo_url.trim() || null,
      instagram_url: form.instagram_url.trim() || null,
      website_url: form.website_url.trim() || null,
      contact_email: form.contact_email.trim() || null,
      created_by: user.id,
    } as any);

    setSubmitting(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Club submitted!', description: 'Your club has been submitted for admin approval.' });
      navigate(form.college_id ? `/colleges/${form.college_id}` : '/colleges');
    }
  };

  if (loading) return <div className="min-h-screen bg-background"><Navbar /><div className="flex h-screen items-center justify-center">Loading...</div></div>;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Create Club" description="Submit a new student club for approval" />
      <Navbar />
      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate('/teams')} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to teams
          </button>

          <h1 className="text-3xl font-medium mb-2">Create a Club</h1>
          <p className="text-muted-foreground mb-8">Your club will be reviewed by an admin before appearing publicly.</p>

          <div className="space-y-6">
            <div>
              <Label htmlFor="name">Club Name *</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" placeholder="E.g. Robotics Club" />
            </div>

            <div>
              <Label htmlFor="college">College *</Label>
              <Select value={form.college_id} onValueChange={(v) => setForm({ ...form, college_id: v })}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select a college" />
                </SelectTrigger>
                <SelectContent>
                  {colleges.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="description">Short Description</Label>
              <Textarea id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="mt-1" placeholder="What is your club about?" />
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

            <Button onClick={handleSubmit} disabled={submitting} className="w-full">
              {submitting ? 'Submitting...' : 'Submit Club for Approval'}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default CreateTeam;
