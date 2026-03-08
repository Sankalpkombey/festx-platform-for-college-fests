import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export const CollegeRequestForm = () => {
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  if (!user) return null;

  return (
    <Button variant="outline" size="sm" onClick={() => navigate('/request-college')}>
      <Plus className="w-4 h-4 mr-1" /> Request a College
    </Button>
  );
};
