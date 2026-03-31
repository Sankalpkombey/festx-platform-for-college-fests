import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { Pencil, UserPlus, Users, Globe, Instagram, ExternalLink, Calendar, MapPin, Mail, ArrowLeft } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

interface Team {
  id: string;
  name: string;
  description: string | null;
  about: string | null;
  logo_url: string | null;
  instagram_url: string | null;
  website_url: string | null;
  contact_email: string | null;
  created_by: string | null;
  status: string | null;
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
  target_date: string;
}

interface CoreMember {
  id: string;
  linkedin_url: string;
  profile: {
    display_name: string | null;
    bio: string | null;
    college_id: string | null;
  } | null;
}

const TeamDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [team, setTeam] = useState<Team | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [coreMembers, setCoreMembers] = useState<CoreMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [canManageTeam, setCanManageTeam] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const [teamRes, eventsRes, membersRes] = await Promise.all([
        supabase.from('student_teams').select('*, colleges(id, name)').eq('id', id).single(),
        supabase
          .from('events')
          .select('id, title, date, time, background_image_url, address, category, target_date')
          .eq('team_id', id)
          .order('target_date', { ascending: false }),
        supabase.from('team_members').select('id, linkedin_url, user_id').eq('team_id', id).eq('status', 'approved'),
      ]);

      if (teamRes.data) setTeam(teamRes.data as any);
      if (eventsRes.data) setEvents(eventsRes.data);

      if (membersRes.data && membersRes.data.length > 0) {
        const userIds = membersRes.data.map((m) => m.user_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, display_name, bio, college_id')
          .in('user_id', userIds);

        const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);
        setCoreMembers(
          membersRes.data.map((m) => ({
            id: m.id,
            linkedin_url: m.linkedin_url,
            profile: profileMap.get(m.user_id) || null,
          }))
        );
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user && teamRes.data) {
        const isCreator = (teamRes.data as any).created_by === user.id;
        const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
        const isMember = membersRes.data?.some((m) => m.user_id === user.id);
        setCanManageTeam(isCreator || !!isAdmin || !!isMember);
      }

      setLoading(false);
    };

    if (id) fetchData();
  }, [id]);

  if (loading)
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex h-screen items-center justify-center">Loading...</div>
      </div>
    );
  if (!team)
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex h-screen items-center justify-center">Team not found</div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={team.name} description={team.description || `Events by ${team.name}`} />
      <Navbar />
      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-5xl mx-auto">
          <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          {team.status === 'pending' && (
            <div className="bg-muted border border-foreground/20 px-4 py-3 mb-6 text-sm text-muted-foreground">
              ⏳ This club is pending admin approval and is not visible to the public yet.
            </div>
          )}
          {team.status === 'rejected' && (
            <div className="bg-destructive/10 border border-destructive/30 px-4 py-3 mb-6 text-sm text-destructive">
              This club submission was rejected.
            </div>
          )}
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-18 h-18 rounded-2xl bg-muted flex items-center justify-center shrink-0 overflow-hidden border border-border">
                {team.logo_url ? (
                  <img src={team.logo_url} alt={team.name} className="w-16 h-16 object-contain" />
                ) : (
                  <Users className="w-7 h-7 text-muted-foreground" />
                )}
              </div>
              <div>
                <h1 className="text-3xl md:text-5xl font-medium">{team.name}</h1>
                {team.colleges?.name && (
                  <button
                    onClick={() => navigate(`/colleges/${team.colleges!.id}`)}
                    className="text-sm text-muted-foreground underline mt-1"
                  >
                    {team.colleges.name}
                  </button>
                )}
              </div>
            </div>

            {canManageTeam && (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate(`/teams/${id}/edit`)}>
                  <Pencil className="w-3.5 h-3.5" /> Edit Page
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigate(`/teams/${id}/members`)}>
                  <UserPlus className="w-3.5 h-3.5" /> Add Members
                </Button>
              </div>
            )}
          </div>

          {/* About Section */}
          <div className="mb-12 border border-border rounded-lg p-6 md:p-8 bg-muted/30">
            <h2 className="text-xl font-medium mb-5">About {team.name}</h2>
            
            {team.description && (
              <p className="text-base text-muted-foreground mb-6 max-w-2xl leading-relaxed">{team.description}</p>
            )}

            {team.about && (
              <div className="mb-6">
                <div className="text-foreground/80 whitespace-pre-wrap max-w-3xl leading-relaxed">{team.about}</div>
              </div>
            )}

            {/* Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
              {team.colleges?.name && (
                <div className="flex items-center gap-3 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">College:</span>
                  <button
                    onClick={() => navigate(`/colleges/${team.colleges!.id}`)}
                    className="text-foreground underline underline-offset-2 hover:text-primary transition-colors"
                  >
                    {team.colleges.name}
                  </button>
                </div>
              )}

              {coreMembers.length > 0 && (
                <div className="flex items-center gap-3 text-sm">
                  <Users className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">Members:</span>
                  <span className="text-foreground">{coreMembers.length} core member{coreMembers.length !== 1 ? 's' : ''}</span>
                </div>
              )}

              {events.length > 0 && (
                <div className="flex items-center gap-3 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">Events:</span>
                  <span className="text-foreground">{events.length} event{events.length !== 1 ? 's' : ''}</span>
                </div>
               )}

              {team.contact_email && (
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">Contact:</span>
                  <a href={`mailto:${team.contact_email}`} className="text-foreground underline underline-offset-2 hover:text-primary transition-colors">
                    {team.contact_email}
                  </a>
                </div>
              )}
            </div>

            {/* Links */}
            {(team.instagram_url || team.website_url) && (
              <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-border">
                {team.instagram_url && (
                  <a
                    href={team.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm border border-foreground/20 px-4 py-2 rounded-md hover:bg-foreground/5 transition-colors"
                  >
                    <Instagram className="w-4 h-4" /> Instagram
                    <ExternalLink className="w-3 h-3 text-muted-foreground" />
                  </a>
                )}
                {team.website_url && (
                  <a
                    href={team.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm border border-foreground/20 px-4 py-2 rounded-md hover:bg-foreground/5 transition-colors"
                  >
                    <Globe className="w-4 h-4" /> Website
                    <ExternalLink className="w-3 h-3 text-muted-foreground" />
                  </a>
                )}
              </div>
            )}
          </div>

          {coreMembers.length > 0 && (
            <div className="mb-12">
              <h2 className="text-xl font-medium mb-4">Core Members</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {coreMembers.map((member) => (
                  <div key={member.id} className="border border-foreground/10 p-4 text-center">
                    <Avatar className="w-14 h-14 mx-auto mb-2">
                      <AvatarFallback className="text-lg">
                        {(member.profile?.display_name || '?')[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <p className="font-medium text-sm">{member.profile?.display_name || 'Member'}</p>
                    {member.profile?.bio && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{member.profile.bio}</p>
                    )}
                    {member.linkedin_url && member.linkedin_url !== 'N/A' && (
                      <a
                        href={member.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground underline mt-1 inline-block"
                      >
                        LinkedIn
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <h2 className="text-xl font-medium mb-4">Events</h2>
          {events.length === 0 ? (
            <p className="text-muted-foreground">No events yet from this team.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {events.map((event) => {
                const isConducted = new Date(event.target_date).getTime() + 3600000 < Date.now();
                return (
                <div key={event.id} onClick={() => navigate(`/event/${event.id}`)} className="cursor-pointer group">
                  <div className="overflow-hidden mb-3 relative">
                    <div
                      className={`aspect-square bg-muted bg-cover bg-center transition-transform duration-500 ease-out group-hover:scale-110 ${isConducted ? 'grayscale-[40%]' : ''}`}
                      style={{ backgroundImage: `url(${event.background_image_url})` }}
                    />
                    {isConducted && <div className="absolute inset-0 bg-black/20" />}
                  </div>
                  <div className="flex gap-1 mb-1">
                    <span className="bg-background border border-foreground/20 px-2 py-0.5 text-[11px] font-medium uppercase">
                      {event.date}
                    </span>
                    {event.category && event.category !== 'other' && (
                      <span className="bg-accent text-accent-foreground border border-foreground/20 px-2 py-0.5 text-[11px] font-medium uppercase">
                        {event.category}
                      </span>
                    )}
                    {isConducted && (
                      <span className="bg-muted text-muted-foreground border border-foreground/20 px-2 py-0.5 text-[11px] font-medium uppercase">
                        Conducted
                      </span>
                    )}
                  </div>
                  <h3 className={`text-lg font-medium ${isConducted ? 'text-muted-foreground' : ''}`}>{event.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{event.address}</p>
                </div>
              )})}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default TeamDetail;
