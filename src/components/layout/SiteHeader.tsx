import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X, Sparkles, LayoutDashboard } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export function SiteHeader({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isDark = tone === 'dark';

  const navItems = user
    ? [
        { to: '/dashboard', label: 'My Capsules' },
        { to: '/how-it-works', label: 'How It Works' },
        { to: '/notifications', label: 'Notifications' },
      ]
    : [
        { to: '/how-it-works', label: 'How It Works' },
        { to: '/create', label: 'Create a Capsule' },
      ];

  const handleLogout = async () => {
    await signOut();
    setOpen(false);
    navigate('/');
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b backdrop-blur-xl transition-colors',
        isDark
          ? 'border-[#F5F0E6]/10 bg-[#101522]/72 text-[#F5F0E6]'
          : 'border-[#806B52]/14 bg-[#F5F0E6]/85 text-[#2A231B]'
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="group flex items-center gap-2.5">
          <span
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full border transition group-hover:scale-105',
              isDark
                ? 'border-[#C9A66B]/45 bg-[#C9A66B]/10 text-[#C9A66B]'
                : 'border-[#806B52]/35 bg-[#E9DFCD] text-[#806B52]'
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="font-serif-display text-lg tracking-tight">
            Digital Time Capsule
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                'text-sm transition',
                location.pathname === item.to
                  ? 'font-medium text-[#C9A66B]'
                  : isDark
                  ? 'text-[#F5F0E6]/75 hover:text-[#F5F0E6]'
                  : 'text-[#5C4F40] hover:text-[#2A231B]'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                to="/notifications"
                className={cn(
                  'rounded-full p-2 transition',
                  isDark ? 'text-[#F5F0E6]/75 hover:bg-white/8' : 'text-[#5C4F40] hover:bg-[#E9DFCD]'
                )}
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
              </Link>
              <Button variant={isDark ? 'gold' : 'midnight'} size="sm" onClick={() => navigate('/dashboard')}>
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </Button>
              <button
                type="button"
                onClick={handleLogout}
                className={cn(
                  'rounded-full p-2 transition',
                  isDark ? 'text-[#F5F0E6]/60 hover:bg-white/8 hover:text-[#F5F0E6]' : 'text-[#5C4F40] hover:bg-[#E9DFCD]'
                )}
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className={cn(
                  'px-3 py-1.5 text-sm transition',
                  isDark ? 'text-[#F5F0E6]/80 hover:text-[#F5F0E6]' : 'text-[#5C4F40] hover:text-[#2A231B]'
                )}
              >
                Sign In
              </Link>
              <Button variant={isDark ? 'gold' : 'midnight'} size="sm" onClick={() => navigate('/create')}>
                Create Capsule
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-full p-2 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={cn(
              'overflow-hidden border-t md:hidden',
              isDark
                ? 'border-[#F5F0E6]/10 bg-[#101522]'
                : 'border-[#806B52]/15 bg-[#F5F0E6]'
            )}
          >
            <div className="flex flex-col gap-2 px-4 py-4">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm hover:bg-[#C9A66B]/10"
                >
                  {item.label}
                </Link>
              ))}
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 rounded-xl px-3 py-2.5 text-left text-sm text-[#C9A66B] hover:bg-[#C9A66B]/10"
                >
                  Sign Out ({user.fullName})
                </button>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Button
                    variant={isDark ? 'outlineLight' : 'outlineDark'}
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setOpen(false);
                      navigate('/auth');
                    }}
                  >
                    Sign In
                  </Button>
                  <Button
                    variant={isDark ? 'gold' : 'midnight'}
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setOpen(false);
                      navigate('/create');
                    }}
                  >
                    Create
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
