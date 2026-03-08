import { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, Users } from 'lucide-react';

interface Team {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  instagram_url: string | null;
  website_url: string | null;
  colleges: { name: string } | null;
}

const Teams = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTeams = async () => {
      const { data, error } = await supabase
        .from('student_teams')
        .select('id, name, description, logo_url, instagram_url, website_url, colleges(name)')
        .eq('status', 'approved' as any)
        .order('name');
      if (!error && data) setTeams(data as any);
      setLoading(false);
    };
    fetchTeams();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Student Teams" description="Browse student teams and organizing committees on FestX" />
      <Navbar />
      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <h1 className="text-3xl md:text-5xl font-medium">Student Teams</h1>
            <Link to="/create-team">
              <Button variant="outline" size="sm"><Plus className="w-4 h-4 mr-1" /> Create Club</Button>
            </Link>
          </div>
          {loading ? (
            <p className="text-muted-foreground">Loading teams...</p>
          ) : teams.length === 0 ? (
            <p className="text-muted-foreground">No teams added yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {teams.map((team) => (
                <div
                  key={team.id}
                  onClick={() => navigate(`/teams/${team.id}`)}
                  className="border border-foreground/20 p-5 cursor-pointer hover:border-foreground transition-colors flex items-start gap-4"
                >
                  <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                    {team.logo_url ? (
                      <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain" />
                    ) : (
                      <Users className="w-6 h-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-medium">{team.name}</h3>
                    {team.colleges?.name && <p className="text-sm text-muted-foreground">{team.colleges.name}</p>}
                    {team.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{team.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Teams;
