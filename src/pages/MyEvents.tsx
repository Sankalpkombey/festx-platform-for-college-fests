import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { SEOHead } from '@/components/SEOHead';

interface Registrant {
  id: string;
  registered_at: string;
  display_name: string | null;
  phone: string | null;
  bio: string | null;
  college_name: string | null;
}

interface EventWithRegistrants {
  id: string;
  title: string;
  date: string;
  time: string;
  background_image_url: string;
  target_date: string;
  registrants: Registrant[];
}

const MyEvents = () => {
  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<EventWithRegistrants[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingEvent, setViewingEvent] = useState<EventWithRegistrants | null>(null);
  const [selectedRegistrant, setSelectedRegistrant] = useState<Registrant | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { navigate('/'); return; }
      setUser(session.user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) { navigate('/'); return; }
      setUser(session.user);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (user) fetchMyEvents();
  }, [user]);

  const fetchMyEvents = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Fetch created events
      const { data: created, error } = await supabase
        .from('events')
        .select('id, title, date, time, background_image_url, target_date')
        .eq('created_by', user.id)
        .order('target_date', { ascending: false });

      if (error) throw error;

      // Fetch registrations for all created events
      const eventIds = (created || []).map(e => e.id);
      let registrantMap: Record<string, Registrant[]> = {};

      if (eventIds.length > 0) {
        const { data: regs } = await supabase
          .from('event_registrations')
          .select('id, event_id, registered_at, user_id')
          .in('event_id', eventIds);

        if (regs && regs.length > 0) {
          const userIds = [...new Set(regs.map(r => r.user_id))];
          const { data: profiles } = await supabase
            .from('profiles')
            .select('user_id, display_name, phone, bio, college_id')
            .in('user_id', userIds);

          // Get college names
          const collegeIds = [...new Set((profiles || []).map(p => p.college_id).filter(Boolean))] as string[];
          let collegeMap: Record<string, string> = {};
          if (collegeIds.length > 0) {
            const { data: colleges } = await supabase.from('colleges').select('id, name').in('id', collegeIds);
            collegeMap = Object.fromEntries((colleges || []).map(c => [c.id, c.name]));
          }

          const profileMap = Object.fromEntries((profiles || []).map(p => [p.user_id, p]));

          for (const reg of regs) {
            const profile = profileMap[reg.user_id];
            const registrant: Registrant = {
              id: reg.id,
              registered_at: reg.registered_at,
              display_name: profile?.display_name || null,
              phone: profile?.phone || null,
              bio: profile?.bio || null,
              college_name: profile?.college_id ? collegeMap[profile.college_id] || null : null,
            };
            if (!registrantMap[reg.event_id]) registrantMap[reg.event_id] = [];
            registrantMap[reg.event_id].push(registrant);
          }
        }
      }

      setEvents((created || []).map(e => ({
        ...e,
        registrants: registrantMap[e.id] || [],
      })));
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      const { error } = await supabase.from('events').delete().eq('id', eventId);
      if (error) throw error;
      toast.success('Event deleted successfully');
      fetchMyEvents();
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error deleting event:', error);
      toast.error('Failed to delete event');
    }
  };

  return (
    <>
      <SEOHead 
        title="My Events"
        description="Manage your created events and view registrants"
      />
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-32 pb-20 px-4 md:px-8">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-medium leading-tight mb-8">
            My Events
          </h1>

          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading events...</div>
          ) : events.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">You haven't created any events yet</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-8">
              {events.map((event) => {
                const isConducted = new Date(event.target_date).getTime() + 3600000 < Date.now();
                return (
                <div key={event.id} className="group">
                  <div className="overflow-hidden mb-3 relative">
                    <div 
                      className={`aspect-[4/3] bg-muted bg-cover bg-center transition-transform duration-500 ease-out group-hover:scale-110 cursor-pointer ${isConducted ? 'grayscale-[40%]' : ''}`}
                      style={{ backgroundImage: `url(${event.background_image_url})` }}
                      onClick={() => navigate(`/event/${event.id}/edit`)}
                    />
                    {isConducted && <div className="absolute inset-0 bg-black/20 pointer-events-none" />}
                    <div className="absolute top-4 left-4 flex flex-col gap-0">
                      <div className="bg-background border border-foreground px-3 h-[23px] flex items-center">
                        <div className="text-[11px] font-medium uppercase leading-none">{event.date}</div>
                      </div>
                      <div className="bg-background border border-t-0 border-foreground px-3 h-[23px] flex items-center">
                        <div className="text-[11px] font-medium leading-none">{event.time}</div>
                      </div>
                      {isConducted && (
                        <div className="bg-muted border border-t-0 border-foreground px-3 h-[23px] flex items-center">
                          <div className="text-[11px] font-medium uppercase leading-none text-muted-foreground">CONDUCTED</div>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm('Are you sure you want to delete this event?')) {
                          handleDeleteEvent(event.id);
                        }
                      }}
                      className="absolute top-4 right-4 bg-white border border-black p-2 hover:bg-red-500 hover:text-white hover:border-red-500 transition-colors opacity-0 group-hover:opacity-100"
                      aria-label="Delete event"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className={`text-base font-medium ${isConducted ? 'text-muted-foreground' : ''}`}>{event.title}</h3>
                  <button
                    onClick={() => setViewingEvent(event)}
                    className="mt-2 text-[11px] font-medium uppercase tracking-wider border border-foreground/20 px-3 py-1.5 hover:bg-foreground hover:text-background transition-colors"
                  >
                    View Registrants ({event.registrants.length})
                  </button>
                </div>
              )})}
            </div>
          )}
        </div>
      </div>

      {/* Registrants List Modal */}
      {viewingEvent && !selectedRegistrant && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/50" onClick={() => setViewingEvent(null)}>
          <div className="bg-background border border-foreground/20 w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col relative" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-foreground/10">
              <div>
                <h2 className="text-lg font-medium">{viewingEvent.title}</h2>
                <p className="text-sm text-muted-foreground mt-0.5">{viewingEvent.registrants.length} registrant{viewingEvent.registrants.length !== 1 ? 's' : ''}</p>
              </div>
              <button onClick={() => setViewingEvent(null)} className="p-1 hover:bg-muted transition-colors" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1">
              {viewingEvent.registrants.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground text-center">No registrants yet.</p>
              ) : (
                <div className="divide-y divide-foreground/10">
                  {viewingEvent.registrants.map((reg) => (
                    <div key={reg.id} className="flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{reg.display_name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {reg.college_name || 'No college'} · Registered {new Date(reg.registered_at).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedRegistrant(reg)}
                        className="flex-shrink-0 ml-4 text-[11px] font-medium uppercase tracking-wider border border-foreground/20 px-3 py-1.5 hover:bg-foreground hover:text-background transition-colors"
                      >
                        View Profile
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Registrant Profile Modal */}
      {selectedRegistrant && (
        <div className="fixed inset-0 z-[3100] flex items-center justify-center bg-black/50" onClick={() => setSelectedRegistrant(null)}>
          <div className="bg-background border border-foreground/20 w-full max-w-md mx-4 p-6 relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedRegistrant(null)}
              className="absolute top-4 right-4 p-1 hover:bg-muted transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-xl font-medium mb-6">{selectedRegistrant.display_name || 'Unknown User'}</h2>

            <div className="space-y-4">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">College</span>
                <p className="text-sm">{selectedRegistrant.college_name || '—'}</p>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">Phone</span>
                <p className="text-sm">{selectedRegistrant.phone || '—'}</p>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">Bio</span>
                <p className="text-sm">{selectedRegistrant.bio || '—'}</p>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">Registered On</span>
                <p className="text-sm">{new Date(selectedRegistrant.registered_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MyEvents;
