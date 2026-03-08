import { useEffect, useRef, useState } from 'react';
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

const StatCard = ({ stat, isVisible }: { stat: StatItem; isVisible: boolean }) => {
  const count = useCountUp(stat.value, isVisible);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="border border-foreground px-6 md:px-10 py-4 md:py-6">
        <span className="text-4xl md:text-6xl lg:text-7xl font-medium tabular-nums">
          {count}{stat.suffix}
        </span>
      </div>
      <span className="text-sm md:text-base text-muted-foreground uppercase tracking-widest">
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
    <div ref={ref} className="flex flex-col items-center justify-center gap-8 md:gap-12 px-4">
      <h2 className="text-lg md:text-xl font-medium text-muted-foreground uppercase tracking-widest">
        Our community in numbers
      </h2>
      <div className="flex flex-wrap items-center justify-center gap-6 md:gap-12">
        {stats.map((stat) => (
          <StatCard key={stat.label} stat={stat} isVisible={isVisible} />
        ))}
      </div>
    </div>
  );
};
