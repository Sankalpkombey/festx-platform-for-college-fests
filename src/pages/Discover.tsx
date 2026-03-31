import React, { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { Navbar } from '@/components/Navbar';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { CalendarIcon, Search, X } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import arrowDown from '@/assets/arrow-down.png';
import { SEOHead } from '@/components/SEOHead';
import { EventsCarousel } from '@/components/EventsCarousel';
import { RotatingBadge } from '@/components/RotatingBadge';
import { Footer } from '@/components/Footer';
import { MarqueeStrip } from '@/components/MarqueeStrip';
import { StatsCounter } from '@/components/StatsCounter';
import { FeaturedEvent } from '@/components/FeaturedEvent';
import { AuthSheet } from '@/components/AuthSheet';

const CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'sports', label: 'Sports' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'seminar', label: 'Seminar' },
  { value: 'fest', label: 'Fest' },
  { value: 'competition', label: 'Competition' },
  { value: 'other', label: 'Other' },
];

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  background_image_url: string;
  target_date: string;
  address: string;
  category: string | null;
}

const EventCard = ({ event }: { event: Event }) => {
  const navigate = useNavigate();

  const getEventStatus = () => {
    const now = new Date().getTime();
    const target = new Date(event.target_date).getTime();
    const oneHour = 1000 * 60 * 60;
    if (now > target + oneHour) return 'conducted';
    if (now >= target && now <= target + oneHour) return 'live';
    return 'upcoming';
  };

  const eventStatus = getEventStatus();
  const isConducted = eventStatus === 'conducted';

  return (
    <div
      className="relative cursor-pointer group"
      onClick={() => navigate(`/event/${event.id}`)}>
      <div className="overflow-hidden mb-1.5 sm:mb-3 relative">
        <div
          className={`aspect-square bg-muted bg-cover bg-center transition-transform duration-500 ease-out group-hover:scale-110 ${isConducted ? 'grayscale-[40%]' : ''}`}
          style={{ backgroundImage: `url(${event.background_image_url})` }}>
        </div>
        {isConducted && (
          <div className="absolute inset-0 bg-black/20" />
        )}
      </div>
      <div className="absolute top-2 left-2 sm:top-4 sm:left-4 flex flex-col gap-0">
        <div className="bg-background border border-foreground px-1.5 sm:px-3 h-[18px] sm:h-[23px] flex items-center">
          <div className="text-[9px] sm:text-[11px] font-medium uppercase leading-none">{event.date}</div>
        </div>
        <div className="bg-background border border-t-0 border-foreground px-1.5 sm:px-3 h-[18px] sm:h-[23px] flex items-center">
          <div className="text-[9px] sm:text-[11px] font-medium leading-none">{event.time}</div>
        </div>
        {event.category && event.category !== 'other' && (
          <div className="bg-[#ff6bff] border border-t-0 border-foreground px-1.5 sm:px-3 h-[18px] sm:h-[23px] flex items-center">
            <div className="text-[9px] sm:text-[11px] font-medium uppercase leading-none">{event.category}</div>
          </div>
        )}
        {eventStatus === 'live' && (
          <div className="bg-background border border-t-0 border-foreground px-1.5 sm:px-3 h-[18px] sm:h-[23px] flex items-center">
            <div className="text-[9px] sm:text-[11px] font-medium uppercase leading-none">LIVE NOW</div>
          </div>
        )}
        {isConducted && (
          <div className="bg-muted border border-t-0 border-foreground px-1.5 sm:px-3 h-[18px] sm:h-[23px] flex items-center">
            <div className="text-[9px] sm:text-[11px] font-medium uppercase leading-none text-muted-foreground">CONDUCTED</div>
          </div>
        )}
      </div>
      <h3 className={`text-sm sm:text-lg font-medium leading-tight line-clamp-2 ${isConducted ? 'text-muted-foreground' : ''}`}>{event.title}</h3>
      <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 line-clamp-1">{event.address}</p>
    </div>
  );
};

const ROTATING_WORDS = ['fests', 'hackathons', 'seminars', 'sports'];
const LONGEST_WORD = 'hackathons';

const EVENTS_PER_PAGE = 12;

const Discover = () => {
  const navigate = useNavigate();
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [userCountry, setUserCountry] = useState<string>('the world');
  const [initialDateSet, setInitialDateSet] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [visibleCount, setVisibleCount] = useState(EVENTS_PER_PAGE);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    fetchEvents();
    detectUserCountry();
    supabase.auth.getUser().then(({ data: { user } }) => setIsLoggedIn(!!user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session?.user);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Set initial date only if there are events today
  useEffect(() => {
    if (!initialDateSet && events.length > 0) {
      const today = new Date();
      const now = today.getTime();
      const oneHour = 1000 * 60 * 60;

      const hasEventsToday = events.some((event) => {
        const eventDate = new Date(event.target_date);
        const target = eventDate.getTime();
        const hasEnded = target < now - oneHour;
        if (hasEnded) return false;
        return (
          eventDate.getFullYear() === today.getFullYear() &&
          eventDate.getMonth() === today.getMonth() &&
          eventDate.getDate() === today.getDate()
        );
      });

      if (hasEventsToday) {
        setDate(today);
      }
      setInitialDateSet(true);
    }
  }, [events, initialDateSet]);

  const detectUserCountry = async () => {
    try {
      const response = await fetch('https://www.cloudflare.com/cdn-cgi/trace');
      const data = await response.text();
      const locMatch = data.match(/loc=([A-Z]{2})/);
      if (locMatch && locMatch[1]) {
        const countryCode = locMatch[1];
        const countryNames: { [key: string]: string } = {
          'US': 'United States', 'GB': 'United Kingdom', 'CA': 'Canada', 'AU': 'Australia',
          'DE': 'Germany', 'FR': 'France', 'IT': 'Italy', 'ES': 'Spain', 'NL': 'Netherlands',
          'BE': 'Belgium', 'SE': 'Sweden', 'NO': 'Norway', 'DK': 'Denmark', 'FI': 'Finland',
          'PL': 'Poland', 'CH': 'Switzerland', 'AT': 'Austria', 'IE': 'Ireland', 'PT': 'Portugal',
          'IN': 'India', 'JP': 'Japan', 'CN': 'China', 'KR': 'South Korea', 'BR': 'Brazil',
          'MX': 'Mexico', 'AR': 'Argentina', 'CL': 'Chile', 'CO': 'Colombia', 'SG': 'Singapore',
          'NZ': 'New Zealand', 'ZA': 'South Africa', 'RU': 'Russia', 'TR': 'Turkey', 'GR': 'Greece'
        };
        setUserCountry(countryNames[countryCode] || countryCode);
      }
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error detecting country:', error);
      setUserCountry('the world');
    }
  };

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('id, title, date, time, background_image_url, target_date, address, category')
        .order('target_date', { ascending: true });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter events based on selected date, category, and hide ended events
  const filteredEvents = events.filter((event) => {
    const now = new Date().getTime();
    const target = new Date(event.target_date).getTime();
    const oneHour = 1000 * 60 * 60;
    const hasEnded = target < now - oneHour;
    if (hasEnded) return false;

    if (selectedCategory !== 'all' && event.category !== selectedCategory) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!event.title.toLowerCase().includes(q) && !event.address.toLowerCase().includes(q)) return false;
    }

    if (!date) return true;
    const eventDate = new Date(event.target_date);
    const selectedDate = new Date(date);
    return (
      eventDate.getFullYear() === selectedDate.getFullYear() &&
      eventDate.getMonth() === selectedDate.getMonth() &&
      eventDate.getDate() === selectedDate.getDate()
    );
  });

  // Reset visible count when filters change
  useEffect(() => {
    setVisibleCount(EVENTS_PER_PAGE);
  }, [selectedCategory, searchQuery, date]);

  const paginatedEvents = filteredEvents.slice(0, visibleCount);
  const hasMore = visibleCount < filteredEvents.length;

  const scrollToEvents = () => {
    const eventsSection = document.getElementById('events-section');
    eventsSection?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleGetStarted = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setIsAuthOpen(true); return; }

    const { data } = await supabase
      .from('team_members')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'approved')
      .limit(1);

    if (data && data.length > 0) {
      navigate('/create-event');
    } else {
      toast.error('You need to be an approved team member to create events. Join a team first!');
      navigate('/teams');
    }
  };

  return (
    <div className="bg-background h-screen overflow-y-auto snap-y snap-mandatory">
      <AuthSheet isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <SEOHead
        title="Discover Events"
        description="Explore popular events near you, browse by category, or check out some of the great community calendars."
        keywords="events, discover events, community events, local events, event calendar"
      />

      <div className="animate-fade-in fixed top-0 left-0 right-0 z-50" style={{ animationDelay: '0.1s', animationFillMode: 'both' }}>
        <Navbar />
      </div>

      <RotatingBadge
        text="BROWSE"
        onClick={scrollToEvents}
        showIcon={true}
        icon={<img src={arrowDown} alt="Arrow down" className="w-6 h-6 md:w-7 md:h-7 lg:w-12 lg:h-12" />}
      />

      {/* Hero Section */}
      <section
        ref={heroRef}
        onMouseMove={handleMouseMove}
        className="h-screen snap-start snap-always flex flex-col items-center justify-center px-4 md:px-8 relative overflow-hidden"
      >
        {/* Line grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.12] pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(hsl(var(--foreground)) 0.5px, transparent 0.5px), linear-gradient(90deg, hsl(var(--foreground)) 0.5px, transparent 0.5px)`,
            backgroundSize: '50px 50px',
          }}
        />
        {/* Radial fade so dots dissolve at edges */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at center, transparent 40%, hsl(var(--background)) 75%)',
          }}
        />
        {/* Mouse-follow cursor glow */}
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background: `radial-gradient(350px circle at ${mousePos.x}px ${mousePos.y}px, hsl(var(--pink) / 0.15), transparent 60%)`,
          }}
        />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-medium mb-6 md:mb-10 inline-flex flex-col items-center" style={{ animationDelay: '0.3s', animationFillMode: 'both' }}>
            <div className="flex items-center flex-wrap justify-center">
              <span className="border border-foreground px-2 sm:px-3 md:px-6 py-1.5 sm:py-2 md:py-4 animate-fade-in" style={{ animationDelay: '0.3s', animationFillMode: 'both' }}>Discover</span>
              <span className="bg-[#ff6bff] border border-foreground px-2 sm:px-3 md:px-6 py-1.5 sm:py-2 md:py-4 rounded-[16px] sm:rounded-[20px] md:rounded-[40px] -ml-px relative inline-grid text-center overflow-hidden">
                {/* Invisible sizer for consistent width */}
                <span className="invisible col-start-1 row-start-1">{LONGEST_WORD}</span>
                {ROTATING_WORDS.map((word, i) => (
                  <span
                    key={word}
                    className="col-start-1 row-start-1 transition-all duration-500 ease-in-out"
                    style={{
                      opacity: i === currentWordIndex ? 1 : 0,
                      transform: i === currentWordIndex ? 'translateY(0)' : i < currentWordIndex || (currentWordIndex === 0 && i === ROTATING_WORDS.length - 1) ? 'translateY(-100%)' : 'translateY(100%)',
                    }}
                  >
                    {word}
                  </span>
                ))}
              </span>
            </div>
            <div className="flex items-center -mt-px">
              <span className="border border-foreground px-2 sm:px-3 md:px-6 py-1.5 sm:py-2 md:py-4 animate-fade-in" style={{ animationDelay: '0.5s', animationFillMode: 'both' }}>across</span>
              <span className="border border-l-0 border-foreground px-2 sm:px-3 md:px-6 py-1.5 sm:py-2 md:py-4 animate-fade-in" style={{ animationDelay: '0.6s', animationFillMode: 'both' }}>colleges</span>
            </div>
          </h1>
          <p className="text-sm md:text-base lg:text-[18px] text-foreground max-w-2xl mx-auto px-2 animate-fade-in" style={{ animationDelay: '0.8s', animationFillMode: 'both' }}>
            Explore fests, hackathons, seminars, sports and more happening across colleges near you.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8 md:mt-10 animate-fade-in" style={{ animationDelay: '1.0s', animationFillMode: 'both' }}>
            {!isLoggedIn && (
              <button
                onClick={handleGetStarted}
                className="border border-foreground bg-foreground text-background px-6 py-2.5 text-[11px] md:text-xs font-medium uppercase tracking-[0.15em] hover:bg-background hover:text-foreground transition-colors duration-200"
              >
                Get Started
              </button>
            )}
            <button
              onClick={scrollToEvents}
              className={cn(
                "border border-foreground px-6 py-2.5 text-[11px] md:text-xs font-medium uppercase tracking-[0.15em] transition-colors duration-200",
                isLoggedIn
                  ? "bg-foreground text-background hover:bg-background hover:text-foreground"
                  : "text-foreground hover:bg-foreground hover:text-background"
              )}
            >
              Browse Events
            </button>
          </div>
        </div>
      </section>

      {/* Marquee Strip */}
      <MarqueeStrip />

      {/* Auto-scrolling Events Carousel */}
      <section className="min-h-screen snap-start flex items-center overflow-hidden">
        <EventsCarousel />
      </section>

      {/* Stats Counter */}
      <section className="min-h-screen snap-start flex items-center justify-center">
        <StatsCounter />
      </section>

      {/* Featured Event Spotlight */}
      <section className="h-screen snap-start snap-always">
        <FeaturedEvent />
      </section>

      {/* Events Section */}
      <section id="events-section" className="min-h-screen snap-start snap-always px-4 md:px-8 pb-16 pt-24 md:pt-32">
        <div>
          {/* Search + Location row */}
          <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-2 sm:gap-0 mb-6 md:mb-8 animate-fade-in" style={{ animationDelay: '0.8s', animationFillMode: 'both' }}>
            <div className="relative w-full sm:w-auto mb-2 sm:mb-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border border-foreground bg-background px-3 py-1 pl-9 pr-8 text-base md:text-lg lg:text-xl font-normal w-full sm:w-[240px] md:w-[300px] focus:outline-none focus:ring-1 focus:ring-foreground transition-colors placeholder:text-muted-foreground"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <h2 className="text-base md:text-lg lg:text-xl font-normal sm:ml-2">Browsing events in</h2>
            <span className="text-base md:text-lg lg:text-xl font-normal border border-foreground px-2 py-1 sm:ml-2">{userCountry}</span>

            {/* Calendar button for mobile/tablet */}
            <div className="lg:hidden flex items-center gap-0">
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    className={cn(
                      "text-base md:text-lg lg:text-xl font-normal border border-foreground px-2 py-1 flex items-center bg-background hover:bg-muted transition-colors",
                      !date && "text-muted-foreground"
                    )}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "MMM do, yyyy") : <span>Pick a date</span>}
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date} onSelect={setDate} className={cn("p-3 pointer-events-auto")} />
                </PopoverContent>
              </Popover>
              {date && (
                <button
                  onClick={() => setDate(undefined)}
                  className="border border-l-0 border-foreground px-2 py-1 text-muted-foreground hover:text-foreground transition-colors h-full"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="flex gap-0 mb-8 overflow-x-auto scrollbar-hide animate-fade-in" style={{ animationDelay: '0.85s', animationFillMode: 'both' }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={cn(
                  "px-3 py-1.5 text-[11px] font-medium uppercase border border-foreground transition-colors -ml-px first:ml-0",
                  selectedCategory === cat.value
                    ? "bg-foreground text-background"
                    : "bg-background text-foreground hover:bg-muted"
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 lg:gap-12 mt-8 md:mt-16">
            {/* Calendar - Desktop only */}
            <div className="hidden lg:block animate-fade-in lg:sticky lg:top-24 self-start" style={{ animationDelay: '0.9s', animationFillMode: 'both' }}>
              <Calendar mode="single" selected={date} onSelect={setDate} className="mx-auto" />
              {date && (
                <button
                  onClick={() => setDate(undefined)}
                  className="mt-2 w-full text-xs text-muted-foreground hover:text-foreground transition-colors border border-foreground px-3 py-1.5 uppercase font-medium"
                >
                  Clear date
                </button>
              )}
            </div>

            {/* Event Grid */}
            <div>
              <div className="grid grid-cols-2 lg:grid-cols-3 lg:col-start-2 gap-3 sm:gap-5">
                {loading ? (
                  <div className="col-span-full text-center py-12">Loading events...</div>
                ) : paginatedEvents.length === 0 ? (
                  <div className="col-span-full text-center py-12">
                    {date ? `No events found for ${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}` : 'No events found'}
                  </div>
                ) : (
                  paginatedEvents.map((event, index) => (
                    <div
                      key={event.id}
                      className="animate-fade-in"
                      style={{ animationDelay: `${0.05 + (index % EVENTS_PER_PAGE) * 0.05}s`, animationFillMode: 'both' }}>
                      <EventCard event={event} />
                    </div>
                  ))
                )}
              </div>

              {/* Load More / Showing count */}
              {!loading && paginatedEvents.length > 0 && (
                <div className="flex flex-col items-center mt-8 gap-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Showing {paginatedEvents.length} of {filteredEvents.length} events
                  </p>
                  {hasMore && (
                    <button
                      onClick={() => setVisibleCount(prev => prev + EVENTS_PER_PAGE)}
                      className="border border-foreground px-6 py-2.5 text-[11px] md:text-xs font-medium uppercase tracking-[0.15em] text-foreground hover:bg-foreground hover:text-background transition-colors duration-200"
                    >
                      Load More Events
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <section className="snap-start pt-16 md:pt-20">
        <Footer />
      </section>
    </div>
  );
};

export default Discover;
