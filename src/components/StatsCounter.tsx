import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, GraduationCap, Users, Ticket, type LucideIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';

interface StatItem {
  label: string;
  value: number;
  suffix: string;
  icon: LucideIcon;
  link: string;
  tooltip: string;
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
  const Icon = stat.icon;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            to={stat.link}
            className="flex flex-col items-center gap-3 hover:scale-105 transition-all duration-300 cursor-pointer group rounded-xl px-6 py-4 hover:bg-accent/50"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
              transition: `opacity 0.6s ease-out ${delay}s, transform 0.6s ease-out ${delay}s`,
            }}
          >
            <Icon className="size-6 text-muted-foreground group-hover:text-primary transition-colors duration-300" />
            <span className="text-5xl md:text-7xl lg:text-8xl font-bold tabular-nums leading-none">
              {count}<span className="text-[hsl(var(--pink))]">{stat.suffix}</span>
            </span>
            <div className="w-8 h-px bg-foreground/30 group-hover:bg-primary/50 transition-colors duration-300" />
            <span className="text-xs md:text-sm text-muted-foreground uppercase tracking-[0.2em] group-hover:text-foreground transition-colors duration-300">
              {stat.label}
            </span>
          </Link>
        </TooltipTrigger>
        <TooltipContent>
          <p>{stat.tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export const StatsCounter = () => {
  const [stats, setStats] = useState<StatItem[]>([
    { label: 'Events', value: 0, suffix: '+', icon: Calendar, link: '/', tooltip: 'Browse all events' },
    { label: 'Colleges', value: 0, suffix: '+', icon: GraduationCap, link: '/colleges', tooltip: 'Explore colleges' },
    { label: 'Teams', value: 0, suffix: '+', icon: Users, link: '/teams', tooltip: 'View teams' },
    { label: 'Registrations', value: 0, suffix: '+', icon: Ticket, link: '/', tooltip: 'See registrations' },
  ]);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchStats = async () => {
      const [eventsRes, collegesRes, teamsRes, regsRes] = await Promise.all([
        supabase.from('events').select('id', { count: 'exact', head: true }),
        supabase.from('colleges').select('id', { count: 'exact', head: true }),
        supabase.from('student_teams').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
        supabase.from('event_registrations').select('id', { count: 'exact', head: true }),
      ]);

      setStats([
        { label: 'Events', value: eventsRes.count || 0, suffix: '+', icon: Calendar, link: '/', tooltip: 'Browse all events' },
        { label: 'Colleges', value: collegesRes.count || 0, suffix: '+', icon: GraduationCap, link: '/colleges', tooltip: 'Explore colleges' },
        { label: 'Teams', value: teamsRes.count || 0, suffix: '+', icon: Users, link: '/teams', tooltip: 'View teams' },
        { label: 'Registrations', value: regsRes.count || 0, suffix: '+', icon: Ticket, link: '/', tooltip: 'See registrations' },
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
    <div ref={ref} className="relative flex flex-col items-center justify-center gap-10 md:gap-14 px-4 py-16 overflow-hidden">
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

      <div className="relative z-10 w-full max-w-4xl mx-auto">
        <div className="w-full h-px bg-foreground/10 mb-10 md:mb-14" />
        <div className="flex flex-wrap items-start justify-center gap-6 md:gap-10 lg:gap-14">
          {stats.map((stat, index) => (
            <Fragment key={stat.label}>
              {index > 0 && (
                <div className="hidden md:block w-px h-16 bg-foreground/10 self-center" />
              )}
              <StatCard stat={stat} isVisible={isVisible} delay={index * 0.15} />
            </Fragment>
          ))}
        </div>
      </div>

      {/* CTA tagline */}
      <div
        className="relative z-10 flex flex-col items-center gap-4 text-center"
        style={{
          opacity: isVisible ? 1 : 0,
          transform: isVisible ? 'translateY(0)' : 'translateY(12px)',
          transition: 'opacity 0.8s ease-out 0.8s, transform 0.8s ease-out 0.8s',
        }}
      >
        <p className="text-sm md:text-base text-muted-foreground max-w-md">
          Join the movement. Create, discover, and participate.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => {
            const section = document.getElementById('events-section');
            if (section) {
              section.scrollIntoView({ behavior: 'smooth' });
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          Explore Events
        </Button>
      </div>
    </div>
  );
};
