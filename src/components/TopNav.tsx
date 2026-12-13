import React from 'react';
import { LogIn, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import type { User } from 'firebase/auth';

export type AppSection =
  | 'home'
  | 'workspace'
  | 'results'
  | 'brief'
  | 'questions'
  | 'how-it-works'
  | 'login';

interface TopNavProps {
  activeSection: AppSection;
  hasAnalysis: boolean;
  user: User | null;
  authReady: boolean;
  onNavigate: (section: AppSection) => void;
  onSignOut: () => void;
}

export function TopNav({
  activeSection,
  hasAnalysis,
  user,
  authReady,
  onNavigate,
  onSignOut,
}: TopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navItems: Array<{ id: AppSection; label: string; requiresAnalysis?: boolean }> = [
    { id: 'workspace', label: 'Workspace' },
    { id: 'results', label: 'Analysis', requiresAnalysis: true },
    { id: 'brief', label: 'Project Brief', requiresAnalysis: true },
    { id: 'questions', label: 'Questions', requiresAnalysis: true },
    { id: 'how-it-works', label: 'How It Works' },
  ];

  const handleNavClick = (id: AppSection) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  const userLabel =
    user?.displayName || user?.email || user?.phoneNumber || 'Signed In';

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#E8EEF7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark (35px as selected) */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="text-[35px] leading-none font-bold tracking-tight text-[#14213D] font-display whitespace-nowrap shrink-0 hover:text-[#3563E9] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9] rounded-lg"
        >
          BriefReady
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            const isDisabled = Boolean(item.requiresAnalysis && !hasAnalysis);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={
                  isDisabled
                    ? 'Analyse a client request in the Workspace first'
                    : undefined
                }
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9] rounded ${
                  isActive
                    ? 'text-[#3563E9]'
                    : isDisabled
                      ? 'text-[#64748B]/60 hover:text-[#14213D]'
                      : 'text-[#14213D] hover:text-[#3563E9]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[26px] h-0.5 bg-[#3563E9]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Top-right Actions (Create Brief + Log In / Account) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('workspace')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9] focus-visible:ring-offset-2"
          >
            Create Your Brief
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <span
                title={userLabel}
                className="inline-flex items-center gap-1.5 max-w-[160px] px-3 py-2 text-xs font-medium text-[#14213D] bg-[#F4F7FB] border border-[#E8EEF7] rounded-[10px]"
              >
                <UserIcon className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                <span className="truncate">{userLabel}</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4 text-[#64748B]" />
                Log Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNavClick('login')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-[10px] border transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9] ${
                activeSection === 'login'
                  ? 'bg-[#3563E9]/10 border-[#3563E9]/30 text-[#3563E9]'
                  : 'bg-white border-[#E8EEF7] text-[#14213D] hover:bg-[#F4F7FB]'
              }`}
            >
              <LogIn className="w-4 h-4" />
              Log In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-[#E8EEF7] text-[#14213D] hover:bg-[#F4F7FB]"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E8EEF7] bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className={`block w-full text-left px-3 py-2.5 rounded-[10px] text-sm font-medium ${
              activeSection === 'home'
                ? 'bg-[#F4F7FB] text-[#3563E9]'
                : 'text-[#14213D] hover:bg-[#F4F7FB]'
            }`}
          >
            Home
          </button>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-[10px] text-sm font-medium ${
                activeSection === item.id
                  ? 'bg-[#F4F7FB] text-[#3563E9]'
                  : 'text-[#14213D] hover:bg-[#F4F7FB]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 space-y-2">
            <button
              type="button"
              onClick={() => handleNavClick('workspace')}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px]"
            >
              Create Your Brief
            </button>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px]"
              >
                <LogOut className="w-4 h-4" />
                Log Out ({userLabel})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavClick('login')}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px]"
              >
                <LogIn className="w-4 h-4" />
                Log In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
