import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';

const requestSchema = z.object({
  name: z.string().trim().min(1, 'College name is required').max(200),
  city: z.string().trim().min(1, 'City is required').max(100),
  state: z.string().trim().min(1, 'State is required').max(100),
  website_url: z.string().trim().url('Invalid URL').max(500).optional().or(z.literal('')),
  college_id_number: z.string().trim().min(1, 'College ID number is required').max(50),
  college_email: z.string().trim().email('Invalid email address').max(255),
  linkedin_url: z.string().trim().url('Invalid LinkedIn URL').max(500),
  designation: z.string().trim().min(1, 'Designation is required').max(100),
});

type FormFields = z.infer<typeof requestSchema>;
type FieldErrors = Partial<Record<keyof FormFields, string>>;

const RequestCollege = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [form, setForm] = useState({
    name: '',
    city: '',
    state: '',
    website_url: '',
    college_id_number: '',
    college_email: '',
    linkedin_url: '',
    designation: '',
  });

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/auth'); return; }
      setLoading(false);
    };
    check();
  }, [navigate]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast({ title: 'Invalid file type', description: 'Please upload a JPG, PNG, or WebP image', variant: 'destructive' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Logo must be less than 2MB', variant: 'destructive' });
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setUploading(true);
    const ext = file.name.split('.').pop();
    const fileName = `${user.id}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage.from('college-logos').upload(fileName, file);
    if (uploadError) {
      toast({ title: 'Upload failed', description: uploadError.message, variant: 'destructive' });
      setUploading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from('college-logos').getPublicUrl(fileName);
    setLogoUrl(publicUrl);
    setUploading(false);
    toast({ title: 'Logo uploaded' });
  };

  const handleSubmit = async () => {
    const parsed = requestSchema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: FieldErrors = {};
      parsed.error.errors.forEach((err) => {
        const field = err.path[0] as keyof FormFields;
        if (!fieldErrors[field]) fieldErrors[field] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate('/auth'); return; }

    setSubmitting(true);
    const { error } = await supabase.from('college_requests' as any).insert({
      name: form.name.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      website_url: form.website_url.trim() || null,
      college_id_number: form.college_id_number.trim(),
      college_email: form.college_email.trim(),
      linkedin_url: form.linkedin_url.trim(),
      designation: form.designation.trim(),
      logo_url: logoUrl || null,
      requested_by: user.id,
    });

    setSubmitting(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Request submitted!', description: 'An admin will review your request after verifying your credentials.' });
      navigate('/colleges');
    }
  };

  const update = (field: keyof FormFields) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [field]: e.target.value });
    if (errors[field]) setErrors({ ...errors, [field]: undefined });
  };

  if (loading) return <div className="min-h-screen bg-background"><Navbar /><div className="flex h-screen items-center justify-center">Loading...</div></div>;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Request a College" description="Submit a request to add your college to FestX" />
      <Navbar />
      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate('/colleges')} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to colleges
          </button>

          <h1 className="text-3xl font-medium mb-2">Request a College</h1>
          <p className="text-muted-foreground mb-8">
            To add your college to FestX, please provide your credentials as a core member. An admin will verify your details before adding the college.
          </p>

          <div className="space-y-8">
            {/* College Details */}
            <div>
              <h2 className="text-lg font-medium mb-4 border-b border-foreground/10 pb-2">College Details</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">College Name *</Label>
                  <Input id="name" value={form.name} onChange={update('name')} className={`mt-1 ${errors.name ? 'border-destructive' : ''}`} placeholder="E.g. Indian Institute of Technology Madras" />
                  {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input id="city" value={form.city} onChange={update('city')} className={`mt-1 ${errors.city ? 'border-destructive' : ''}`} placeholder="E.g. Chennai" />
                    {errors.city && <p className="text-xs text-destructive mt-1">{errors.city}</p>}
                  </div>
                  <div>
                    <Label htmlFor="state">State *</Label>
                    <Input id="state" value={form.state} onChange={update('state')} className={`mt-1 ${errors.state ? 'border-destructive' : ''}`} placeholder="E.g. Tamil Nadu" />
                    {errors.state && <p className="text-xs text-destructive mt-1">{errors.state}</p>}
                  </div>
                </div>
                <div>
                  <Label htmlFor="website_url">College Website</Label>
                  <Input id="website_url" value={form.website_url} onChange={update('website_url')} className={`mt-1 ${errors.website_url ? 'border-destructive' : ''}`} placeholder="https://www.iitm.ac.in" />
                  {errors.website_url && <p className="text-xs text-destructive mt-1">{errors.website_url}</p>}
                </div>
                <div>
                  <Label htmlFor="logo">College Logo</Label>
                  {logoUrl && (
                    <img src={logoUrl} alt="Logo preview" className="w-16 h-16 object-contain mt-1 mb-2 border border-foreground/10 p-1" />
                  )}
                  <Input id="logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleLogoUpload} disabled={uploading} className="mt-1" />
                  {uploading && <p className="text-xs text-muted-foreground mt-1">Uploading...</p>}
                  <p className="text-xs text-muted-foreground mt-1">JPG, PNG, or WebP. Max 2MB.</p>
                </div>
              </div>
            </div>

            {/* Your Credentials */}
            <div>
              <h2 className="text-lg font-medium mb-4 border-b border-foreground/10 pb-2">Your Credentials</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Provide details to verify that you are a core member or representative of this college.
              </p>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="designation">Role / Designation *</Label>
                  <Input id="designation" value={form.designation} onChange={update('designation')} className={`mt-1 ${errors.designation ? 'border-destructive' : ''}`} placeholder="E.g. Student Council President, Cultural Secretary" />
                  {errors.designation && <p className="text-xs text-destructive mt-1">{errors.designation}</p>}
                </div>
                <div>
                  <Label htmlFor="college_id_number">College ID Number *</Label>
                  <Input id="college_id_number" value={form.college_id_number} onChange={update('college_id_number')} className={`mt-1 ${errors.college_id_number ? 'border-destructive' : ''}`} placeholder="Your enrollment/ID number" />
                  {errors.college_id_number && <p className="text-xs text-destructive mt-1">{errors.college_id_number}</p>}
                </div>
                <div>
                  <Label htmlFor="college_email">College Email *</Label>
                  <Input id="college_email" type="email" value={form.college_email} onChange={update('college_email')} className={`mt-1 ${errors.college_email ? 'border-destructive' : ''}`} placeholder="yourname@college.ac.in" />
                  {errors.college_email && <p className="text-xs text-destructive mt-1">{errors.college_email}</p>}
                </div>
                <div>
                  <Label htmlFor="linkedin_url">LinkedIn Profile *</Label>
                  <Input id="linkedin_url" value={form.linkedin_url} onChange={update('linkedin_url')} className={`mt-1 ${errors.linkedin_url ? 'border-destructive' : ''}`} placeholder="https://linkedin.com/in/..." />
                  {errors.linkedin_url && <p className="text-xs text-destructive mt-1">{errors.linkedin_url}</p>}
                </div>
              </div>
            </div>

            <Button onClick={handleSubmit} disabled={submitting} className="w-full">
              {submitting ? 'Submitting...' : 'Submit Request'}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default RequestCollege;
