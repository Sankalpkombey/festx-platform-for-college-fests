import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';
import { z } from 'zod';

const requestSchema = z.object({
  name: z.string().trim().min(1, 'College name is required').max(200),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  website_url: z.string().trim().url('Invalid URL').max(500).optional().or(z.literal('')),
});

export const CollegeRequestForm = () => {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [form, setForm] = useState({ name: '', city: '', state: '', website_url: '' });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const handleSubmit = async () => {
    const parsed = requestSchema.safeParse(form);
    if (!parsed.success) {
      toast({ title: 'Validation Error', description: parsed.error.errors[0].message, variant: 'destructive' });
      return;
    }

    if (!user) {
      toast({ title: 'Please sign in', description: 'You need to be logged in to request a college.', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('college_requests' as any).insert({
      name: form.name.trim(),
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      website_url: form.website_url.trim() || null,
      requested_by: user.id,
    });

    setSubmitting(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Request submitted!', description: 'An admin will review your college request.' });
      setForm({ name: '', city: '', state: '', website_url: '' });
      setOpen(false);
    }
  };

  if (!user) return null;

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="w-4 h-4 mr-1" /> Request a College
      </Button>
    );
  }

  return (
    <div className="border border-foreground/20 p-5 space-y-4">
      <h3 className="font-medium">Request a New College</h3>
      <div>
        <Label htmlFor="req-name">College Name *</Label>
        <Input id="req-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" placeholder="E.g. IIT Madras" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="req-city">City</Label>
          <Input id="req-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="req-state">State</Label>
          <Input id="req-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="mt-1" />
        </div>
      </div>
      <div>
        <Label htmlFor="req-url">Website URL</Label>
        <Input id="req-url" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} className="mt-1" placeholder="https://..." />
      </div>
      <div className="flex gap-2">
        <Button onClick={handleSubmit} disabled={submitting} size="sm">
          {submitting ? 'Submitting...' : 'Submit Request'}
        </Button>
        <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
};
