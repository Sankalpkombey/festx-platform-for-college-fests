import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-foreground bg-background">
      <div className="px-4 md:px-8 py-10 md:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" className="text-xl font-semibold tracking-tight">
              FestX
            </Link>
            <p className="text-sm text-muted-foreground mt-3 max-w-xs">
              Discover fests, hackathons, seminars, sports and more happening across colleges.
            </p>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-wider mb-4">Explore</h4>
            <ul className="space-y-2.5">
              <li><Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Events</Link></li>
              <li><Link to="/colleges" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Colleges</Link></li>
              <li><Link to="/create-event" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Create Event</Link></li>
            </ul>
          </div>

          {/* Teams */}
          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-wider mb-4">Teams</h4>
            <ul className="space-y-2.5">
              <li><Link to="/create-team" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Create Team</Link></li>
              <li><Link to="/request-college" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Request College</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-wider mb-4">Account</h4>
            <ul className="space-y-2.5">
              <li><Link to="/profile" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Profile</Link></li>
              <li><Link to="/my-events" className="text-sm text-muted-foreground hover:text-foreground transition-colors">My Events</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} FestX. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Made for students, by students.
          </p>
        </div>
      </div>
    </footer>
  );
};
