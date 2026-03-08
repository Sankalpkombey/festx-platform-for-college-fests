import React from 'react';
import { ChevronRight, LucideIcon } from 'lucide-react';

interface SettingsRowProps {
  icon: LucideIcon;
  label: string;
  description?: string;
  onClick?: () => void;
  destructive?: boolean;
  rightElement?: React.ReactNode;
}

export const SettingsRow: React.FC<SettingsRowProps> = ({ icon: Icon, label, description, onClick, destructive, rightElement }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3.5 px-4 py-3.5 text-left hover:bg-muted/50 transition-colors ${
      destructive ? 'text-destructive' : 'text-foreground'
    }`}
  >
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
      destructive ? 'bg-destructive/10' : 'bg-pink/10'
    }`}>
      <Icon className={`w-4 h-4 ${destructive ? '' : 'text-pink'}`} />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium">{label}</p>
      {description && <p className="text-[11px] text-muted-foreground mt-0.5">{description}</p>}
    </div>
    {rightElement || <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
  </button>
);

interface SettingsSectionProps {
  title?: string;
  children: React.ReactNode;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({ title, children }) => (
  <div className="mb-5">
    {title && (
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">{title}</p>
    )}
    <div className="bg-card rounded-2xl border border-border overflow-hidden divide-y divide-border shadow-sm">
      {children}
    </div>
  </div>
);
