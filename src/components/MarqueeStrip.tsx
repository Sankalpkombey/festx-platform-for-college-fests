const ITEMS = [
  'FESTS', 'HACKATHONS', 'SEMINARS', 'SPORTS', 'WORKSHOPS', 'CULTURAL', 'COMPETITIONS',
];

export const MarqueeStrip = () => {
  const repeated = [...ITEMS, ...ITEMS, ...ITEMS, ...ITEMS];

  return (
    <div className="w-full overflow-hidden bg-foreground text-background py-4 md:py-5 select-none">
      <div className="flex w-max animate-scroll-left-marquee md:animate-scroll-left whitespace-nowrap">
        {repeated.map((item, i) => (
          <span key={i} className="flex items-center text-sm md:text-base font-medium tracking-widest uppercase">
            <span>{item}</span>
            <span className="mx-4 md:mx-6 text-pink">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
};
