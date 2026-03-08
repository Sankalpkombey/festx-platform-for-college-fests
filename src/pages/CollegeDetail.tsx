import { useState, useEffect } from 'react';
import { GraduationCap, Users, Plus, ArrowLeft } from 'lucide-react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

interface College {
  id: string;
  name: string;
  short_name: string | null;
  city: string | null;
  state: string | null;
  logo_url: string | null;
  website_url: string | null;
}

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  background_image_url: string;
  address: string;
  category: string | null;
}

interface Team {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
}

const CollegeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [college, setCollege] = useState<College | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const [collegeRes, eventsRes, teamsRes] = await Promise.all([
        supabase.from('colleges').select('*').eq('id', id).single(),
        supabase.from('events').select('id, title, date, time, background_image_url, address, category').eq('college_id', id).order('target_date', { ascending: true }),
        supabase.from('student_teams').select('id, name, description, logo_url').eq('college_id', id).eq('status', 'approved' as any).order('name'),
      ]);
      if (collegeRes.data) setCollege(collegeRes.data);
      if (eventsRes.data) setEvents(eventsRes.data);
      if (teamsRes.data) setTeams(teamsRes.data);
      setLoading(false);
    };
    if (id) fetch();
  }, [id]);

  if (loading) return <div className="min-h-screen bg-background"><Navbar /><div className="flex h-screen items-center justify-center">Loading...</div></div>;
  if (!college) return <div className="min-h-screen bg-background"><Navbar /><div className="flex h-screen items-center justify-center">College not found</div></div>;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={college.name} description={`Events and teams from ${college.name}`} />
      <Navbar />
      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-5xl mx-auto">
          <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="flex items-center gap-5 mb-8">
            <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center shrink-0 overflow-hidden border border-border">
              {college.logo_url ? (
                <img src={college.logo_url} alt={college.name} className="w-full h-full object-contain" />
              ) : (
                <GraduationCap className="w-8 h-8 text-muted-foreground" />
              )}
            </div>
            <div>
              <h1 className="text-3xl md:text-5xl font-medium">{college.name}</h1>
              {(college.city || college.state) && (
                <p className="text-muted-foreground mt-1">{[college.city, college.state].filter(Boolean).join(', ')}</p>
              )}
            </div>
          </div>

          {college.website_url && (
            <a href={college.website_url} target="_blank" rel="noopener noreferrer" className="text-sm underline text-muted-foreground mb-8 inline-block">
              Visit website →
            </a>
          )}

          {/* Teams */}
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-medium">Student Teams</h2>
              <Link to={`/create-team?college=${id}`}>
                <Button variant="outline" size="sm"><Plus className="w-4 h-4 mr-1" /> Request a Club</Button>
              </Link>
            </div>
            {teams.length === 0 ? (
              <p className="text-muted-foreground">No clubs yet from this college. Be the first to create one!</p>
            ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {teams.map((team) => (
                  <div key={team.id} onClick={() => navigate(`/teams/${team.id}`)} className="border border-foreground/20 p-3 sm:p-4 cursor-pointer hover:border-foreground transition-colors flex flex-col sm:flex-row items-center sm:items-start gap-2 sm:gap-3 text-center sm:text-left">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                      {team.logo_url ? (
                        <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain" />
                      ) : (
                        <Users className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-medium leading-tight">{team.name}</h3>
                      {team.description && <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 line-clamp-2">{team.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Events */}
          <h2 className="text-xl font-medium mb-4">Events</h2>
          {events.length === 0 ? (
            <p className="text-muted-foreground">No events yet from this college.</p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {events.map((event) => (
                <div key={event.id} onClick={() => navigate(`/event/${event.id}`)} className="cursor-pointer group">
                  <div className="overflow-hidden mb-3">
                    <div className="aspect-square bg-muted bg-cover bg-center transition-transform duration-500 ease-out group-hover:scale-110" style={{ backgroundImage: `url(${event.background_image_url})` }} />
                  </div>
                  <div className="flex gap-1 mb-1">
                    <span className="bg-background border border-foreground/20 px-2 py-0.5 text-[11px] font-medium uppercase">{event.date}</span>
                    {event.category && event.category !== 'other' && (
                      <span className="bg-[#ff6bff] border border-foreground/20 px-2 py-0.5 text-[11px] font-medium uppercase">{event.category}</span>
                    )}
                  </div>
                  <h3 className="text-lg font-medium">{event.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{event.address}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default CollegeDetail;
