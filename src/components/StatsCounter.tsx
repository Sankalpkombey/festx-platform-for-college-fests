import { Fragment, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface StatItem {
  label: string;
  value: number;
  suffix: string;
}

const useCountUp = (target: number, isVisible: boolean, duration = 2000) => {
  const [count, setCount] = useState(0);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!isVisible || hasAnimated.current || target === 0) return;
    hasAnimated.current = true;

    const startTime = performance.now();
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [isVisible, target, duration]);

  return count;
};

const StatCard = ({ stat, isVisible, delay }: { stat: StatItem; isVisible: boolean; delay: number }) => {
  const count = useCountUp(stat.value, isVisible);

  return (
    <div
      className="flex flex-col items-center gap-4 hover:scale-105 transition-transform duration-300 cursor-default"
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
        transition: `opacity 0.6s ease-out ${delay}s, transform 0.6s ease-out ${delay}s`,
      }}
    >
      <span className="text-5xl md:text-7xl lg:text-8xl font-bold tabular-nums leading-none">
        {count}<span className="text-[hsl(var(--pink))]">{stat.suffix}</span>
      </span>
      <div className="w-8 h-px bg-foreground/30" />
      <span className="text-xs md:text-sm text-muted-foreground uppercase tracking-[0.2em]">
        {stat.label}
      </span>
    </div>
  );
};

export const StatsCounter = () => {
  const [stats, setStats] = useState<StatItem[]>([
    { label: 'Events', value: 0, suffix: '+' },
    { label: 'Colleges', value: 0, suffix: '+' },
    { label: 'Registrations', value: 0, suffix: '+' },
  ]);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchStats = async () => {
      const [eventsRes, collegesRes, regsRes] = await Promise.all([
        supabase.from('events').select('id', { count: 'exact', head: true }),
        supabase.from('colleges').select('id', { count: 'exact', head: true }),
        supabase.from('event_registrations').select('id', { count: 'exact', head: true }),
      ]);

      setStats([
        { label: 'Events', value: eventsRes.count || 0, suffix: '+' },
        { label: 'Colleges', value: collegesRes.count || 0, suffix: '+' },
        { label: 'Registrations', value: regsRes.count || 0, suffix: '+' },
      ]);
    };
    fetchStats();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="relative flex flex-col items-center justify-center gap-10 md:gap-14 px-4 py-16">
      {/* Background grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(hsl(var(--foreground)) 0.5px, transparent 0.5px), linear-gradient(90deg, hsl(var(--foreground)) 0.5px, transparent 0.5px)`,
          backgroundSize: '50px 50px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 30%, hsl(var(--background)) 70%)',
        }}
      />

      <h2 className="relative z-10 text-lg md:text-xl font-medium text-muted-foreground uppercase tracking-[0.1em] md:tracking-[0.2em]">
        Our community in numbers
      </h2>

      <div className="relative z-10 w-full max-w-3xl mx-auto">
        <div className="w-full h-px bg-foreground/10 mb-10 md:mb-14" />
        <div className="flex flex-wrap items-start justify-center gap-10 md:gap-16 lg:gap-20">
          {stats.map((stat, index) => (
            <Fragment key={stat.label}>
              {index > 0 && (
                <div className="hidden md:block w-px h-16 bg-foreground/10 self-center" />
              )}
              <StatCard stat={stat} isVisible={isVisible} delay={index * 0.2} />
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};
