import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Users } from 'lucide-react';

interface Event {
  id: string;
  title: string;
  background_image_url: string;
  address: string;
  date: string;
  time: string;
}

export const EventsCarousel = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [regCounts, setRegCounts] = useState<Record<string, number>>({});
  const [isPaused, setIsPaused] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchEvents = async () => {
      const { data, error } = await supabase
        .from('events')
        .select('id, title, background_image_url, address, date, time')
        .order('target_date', { ascending: false })
        .limit(10);

      if (data && !error) {
        setEvents(data);

        // Fetch registration counts via RPC
        const eventIds = data.map(e => e.id);
        const { data: counts } = await supabase.rpc('get_event_registration_counts', {
          event_ids: eventIds,
        });

        if (counts) {
          const map: Record<string, number> = {};
          (counts as { event_id: string; count: number }[]).forEach(c => {
            map[c.event_id] = c.count;
          });
          setRegCounts(map);
        }
      }
    };

    fetchEvents();
  }, []);

  // Touch handlers for mobile pause
  const handleTouchStart = useCallback(() => setIsPaused(true), []);
  const handleTouchEnd = useCallback(() => setIsPaused(false), []);

  if (events.length === 0) return null;

  const multipliedEvents = [...events, ...events];

  return (
    <div className="w-full overflow-hidden bg-background h-[calc(100vh-4rem)] flex flex-col justify-between py-4 md:py-5">
      {/* Section label */}
      <div className="px-4 md:px-8 mb-3 md:mb-4">
        <p className="text-xs md:text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">Trending Events</p>
      </div>

      <div className="relative overflow-hidden flex-1 min-h-0">
        {/* Fade edges */}
        <div className="absolute left-0 top-0 bottom-0 w-8 md:w-16 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-8 md:w-16 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

        <div
          ref={scrollRef}
          className="flex gap-3 md:gap-4 w-max animate-scroll-left-fast will-change-[transform] px-4 md:px-8"
          style={{ animationPlayState: isPaused ? 'paused' : 'running' }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {multipliedEvents.map((event, index) => (
            <div
              key={`${event.id}-${index}`}
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/event/${event.id}`);
              }}
              className="relative flex-shrink-0 w-[55vw] sm:w-[45vw] md:w-[30vw] lg:w-[24vw] aspect-[3/4] max-h-[54vh] lg:max-h-[56vh] cursor-pointer overflow-hidden rounded-sm group"
            >
              <img
                src={event.background_image_url}
                alt={event.title}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/5 transition-opacity duration-300 group-hover:from-black/80" />
              
              {/* Date/time badges */}
              <div className="absolute top-3 left-3 md:top-4 md:left-4 flex flex-col gap-0">
                <div className="bg-background border border-foreground px-2 md:px-3 h-[20px] md:h-[23px] flex items-center">
                  <div className="text-[9px] md:text-[11px] font-medium uppercase leading-none">{event.date}</div>
                </div>
                <div className="bg-background border border-t-0 border-foreground px-2 md:px-3 h-[20px] md:h-[23px] flex items-center">
                  <div className="text-[9px] md:text-[11px] font-medium uppercase leading-none">{event.time}</div>
                </div>
              </div>

              {/* Registration count badge */}
              {regCounts[event.id] > 0 && (
                <div className="absolute top-3 right-3 md:top-4 md:right-4 bg-background/90 backdrop-blur-sm border border-foreground/20 px-2 md:px-2.5 h-[20px] md:h-[23px] flex items-center gap-1">
                  <Users className="w-2.5 h-2.5 md:w-3 md:h-3 text-foreground" />
                  <span className="text-[9px] md:text-[11px] font-medium text-foreground leading-none">
                    {regCounts[event.id]} joined
                  </span>
                </div>
              )}

              {/* Title + address */}
              <div className="absolute bottom-0 left-0 right-0 p-3 md:p-6 text-white">
                <h3 className="text-base md:text-xl font-medium mb-0.5 md:mb-1 tracking-tight leading-snug line-clamp-2">{event.title}</h3>
                <p className="text-[11px] md:text-sm text-white/70 line-clamp-1">{event.address}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Button */}
      <div className="flex justify-center mt-4 md:mt-5 px-4 pb-1">
        <button
          onClick={() => {
            const section = document.getElementById('events-section');
            if (section) {
              section.scrollIntoView({ behavior: 'smooth' });
            } else {
              navigate('/discover');
            }
          }}
          className="border border-foreground px-6 py-2.5 text-[11px] md:text-xs font-medium uppercase tracking-[0.15em] text-foreground hover:bg-foreground hover:text-background transition-colors duration-200"
        >
          View All Events →
        </button>
      </div>
    </div>
  );
};
