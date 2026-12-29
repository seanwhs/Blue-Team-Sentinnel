import { NavLink, Link } from 'react-router-dom';
import { ShieldCheck, BookOpen, Download, FlaskConical, Gamepad2, Upload, GraduationCap, Trophy } from 'lucide-react';
import { cn } from '../lib/utils';
import { RigorToggle } from './RigorToggle';

const NAV = [
  { to: '/reader', label: 'Reader', icon: BookOpen },
  { to: '/live-demo', label: 'Live Demo', icon: FlaskConical },
  { to: '/game', label: 'Packet Defense', icon: Gamepad2 },
  { to: '/uploads', label: 'Library', icon: Upload },
  { to: '/mastery', label: 'Mastery', icon: Trophy },
  { to: '/downloads', label: 'Downloads', icon: Download }
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75 no-print">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold text-white">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
          <span>Blue Team Sentinel</span>
          <span className="hidden rounded-full border border-amber-600/60 bg-amber-900/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300 sm:inline">
            DRAFT EDITION
          </span>
        </Link>
        <nav aria-label="Primary" className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground',
                  isActive && 'bg-secondary text-foreground'
                )
              }
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto md:ml-2">
          <RigorToggle />
        </div>
      </div>
      <nav aria-label="Primary mobile" className="flex gap-1 overflow-x-auto border-t border-border px-3 py-2 md:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-muted-foreground',
                isActive && 'bg-secondary text-foreground'
              )
            }
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-8 no-print">
      <div className="mx-auto max-w-7xl px-4 text-sm text-muted-foreground">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-foreground">Blue Team Sentinel — SOC Operations &amp; AI-Augmented Defense</p>
            <p className="mt-1">
              Draft Edition · MIT (code) · CC BY-SA 4.0 (docs &amp; figures) · Built with FOSS only · Training sandbox — synthetic
              data only, verify before acting.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <GraduationCap className="h-4 w-4" aria-hidden />
            <span>Sean Wong · Enterprise Architect · ACTA-certified Technical Trainer · Singapore</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
