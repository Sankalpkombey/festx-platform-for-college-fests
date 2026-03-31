import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

interface FeaturedEventData {
  id: string;
  title: string;
  date: string;
  time: string;
  address: string;
  background_image_url: string;
  target_date: string;
  category: string | null;
}

const useCountdown = (targetDate: string) => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, new Date(targetDate).getTime() - Date.now());
      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  return timeLeft;
};

export const FeaturedEvent = () => {
  const [event, setEvent] = useState<FeaturedEventData | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from('events')
        .select('id, title, date, time, address, background_image_url, target_date, category')
        .gte('target_date', new Date().toISOString())
        .order('target_date', { ascending: true })
        .limit(1)
        .single();
      if (data) setEvent(data);
    };
    fetch();
  }, []);

  const countdown = useCountdown(event?.target_date || new Date().toISOString());

  if (!event) return <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">No upcoming events</div>;

  const units = [
    { label: 'Days', value: countdown.days },
    { label: 'Hours', value: countdown.hours },
    { label: 'Min', value: countdown.minutes },
    { label: 'Sec', value: countdown.seconds },
  ];

  return (
    <div className="relative w-full h-full flex items-end overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${event.background_image_url})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />

      {/* Content */}
      <div className="relative z-10 w-full p-6 md:p-12 lg:p-16 flex flex-col gap-6 md:gap-8 max-w-4xl">
        <div className="flex flex-col gap-1">
          <span className="text-xs md:text-sm uppercase tracking-widest text-white/60">
            Up Next
          </span>
          {event.category && event.category !== 'other' && (
            <span className="inline-block w-fit bg-pink text-foreground text-[11px] font-medium uppercase px-3 py-1 border border-white/20">
              {event.category}
            </span>
          )}
        </div>

        <h2 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-medium text-white leading-tight line-clamp-3">
          {event.title}
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-white/80 text-sm md:text-base">
          <span>{event.date} · {event.time}</span>
          <span className="hidden sm:inline">—</span>
          <span>{event.address}</span>
        </div>

        {/* Countdown */}
        <div className="flex gap-3 md:gap-4">
          {units.map((u) => (
            <div key={u.label} className="flex flex-col items-center">
              <div className="border border-white/30 bg-white/10 backdrop-blur-sm px-2 sm:px-3 md:px-5 py-1.5 sm:py-2 md:py-3">
                <span className="text-2xl md:text-4xl font-medium text-white tabular-nums">
                  {String(u.value).padStart(2, '0')}
                </span>
              </div>
              <span className="text-[10px] md:text-xs text-white/50 uppercase tracking-wider mt-1">
                {u.label}
              </span>
            </div>
          ))}
        </div>

        <button
          onClick={() => navigate(`/event/${event.id}`)}
          className="w-fit border border-white text-white px-6 py-2.5 text-sm md:text-base font-medium uppercase tracking-wider hover:bg-white hover:text-black transition-colors"
        >
          View Event →
        </button>
      </div>
    </div>
  );
};
