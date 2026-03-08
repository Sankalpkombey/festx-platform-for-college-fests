import React from 'react';

interface RotatingBadgeProps {
  text: string;
  onClick?: () => void;
  showIcon?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

export const RotatingBadge: React.FC<RotatingBadgeProps> = ({
  text,
  onClick,
  showIcon = false,
  icon,
  className = "fixed top-4 right-4 md:top-8 md:right-8"
}) => {
  const getTextRepetitions = (text: string) => {
    const textLength = text.length;
    if (textLength <= 4) return 8;
    if (textLength <= 6) return 6;
    return 5;
  };

  const repetitions = getTextRepetitions(text);
  const offsetIncrement = 100 / repetitions;

  // Generate starburst path with wavy edges
  const generateStarburstPath = () => {
    const cx = 100, cy = 100;
    const outerR = 95, innerR = 80;
    const points = 18;
    const path: string[] = [];

    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      path.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
    }
    path.push('Z');
    return path.join(' ');
  };

  return (
    <div
      className={`${className} w-[60px] h-[60px] md:w-[72px] md:h-[72px] lg:w-[154px] lg:h-[154px] ${onClick ? 'cursor-pointer' : ''} z-40 animate-fade-in`}
      style={{ animationDelay: '0.2s', animationFillMode: 'both' }}
      onClick={onClick}
    >
      {/* Rotating badge */}
      <div className="w-full h-full animate-[spin_20s_linear_infinite] relative">
        <svg viewBox="0 0 200 200" className="w-full h-full absolute inset-0">
          {/* Starburst shape */}
          <path
            d={generateStarburstPath()}
            fill="#f9a8d4"
            stroke="#ec4899"
            strokeWidth="1.5"
          />
          {/* Inner circle */}
          <circle cx="100" cy="100" r="72" fill="none" stroke="#ec4899" strokeWidth="1" opacity="0.5" />

          {/* Circular text */}
          <defs>
            <path id="circlePath" d="M 100, 30 a 70,70 0 1,1 0,140 a 70,70 0 1,1 0,-140" />
          </defs>
          {Array.from({ length: repetitions }).map((_, index) => (
            <text key={index} className="text-[17px] font-black uppercase" fill="#1a1a1a">
              <textPath href="#circlePath" startOffset={`${index * offsetIncrement}%`}>
                {text}
              </textPath>
            </text>
          ))}
        </svg>
      </div>

      {/* Static icon in center */}
      {showIcon && icon && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {icon}
        </div>
      )}
    </div>
  );
};
