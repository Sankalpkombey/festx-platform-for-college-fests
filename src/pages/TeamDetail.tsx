import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';

interface Team {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  instagram_url: string | null;
  website_url: string | null;
  colleges: { id: string; name: string } | null;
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

const TeamDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [team, setTeam] = useState<Team | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const [teamRes, eventsRes] = await Promise.all([
        supabase.from('student_teams').select('*, colleges(id, name)').eq('id', id).single(),
        supabase.from('events').select('id, title, date, time, background_image_url, address, category').eq('team_id', id).order('target_date', { ascending: true }),
      ]);
      if (teamRes.data) setTeam(teamRes.data as any);
      if (eventsRes.data) setEvents(eventsRes.data);
      setLoading(false);
    };
    if (id) fetch();
  }, [id]);

  if (loading) return <div className="min-h-screen bg-background"><Navbar /><div className="flex h-screen items-center justify-center">Loading...</div></div>;
  if (!team) return <div className="min-h-screen bg-background"><Navbar /><div className="flex h-screen items-center justify-center">Team not found</div></div>;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={team.name} description={team.description || `Events by ${team.name}`} />
      <Navbar />
      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-4 mb-4">
            {team.logo_url && <img src={team.logo_url} alt={team.name} className="w-16 h-16 object-contain" />}
            <div>
              <h1 className="text-3xl md:text-5xl font-medium">{team.name}</h1>
              {team.colleges?.name && (
                <button onClick={() => navigate(`/colleges/${team.colleges!.id}`)} className="text-sm text-muted-foreground underline mt-1">
                  {team.colleges.name}
                </button>
              )}
            </div>
          </div>

          {team.description && <p className="text-base text-muted-foreground mb-6 max-w-2xl">{team.description}</p>}

          <div className="flex gap-3 mb-10">
            {team.instagram_url && (
              <a href={team.instagram_url} target="_blank" rel="noopener noreferrer" className="text-sm border border-foreground/20 px-3 py-1.5 hover:border-foreground transition-colors">
                Instagram
              </a>
            )}
            {team.website_url && (
              <a href={team.website_url} target="_blank" rel="noopener noreferrer" className="text-sm border border-foreground/20 px-3 py-1.5 hover:border-foreground transition-colors">
                Website
              </a>
            )}
          </div>

          <h2 className="text-xl font-medium mb-4">Events</h2>
          {events.length === 0 ? (
            <p className="text-muted-foreground">No events yet from this team.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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

export default TeamDetail;
