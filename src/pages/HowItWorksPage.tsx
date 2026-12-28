import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Lock, Mail, Sparkles, UserCheck, Gift, BookOpen } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { Eyebrow } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const CREATOR_STEPS = [
  {
    icon: Sparkles,
    title: 'Craft your capsule',
    body: 'Choose a title, cover photograph, visual theme, and a warm personal invitation message for the people you love.',
  },
  {
    icon: Mail,
    title: 'Share one quiet link',
    body: 'Send your unique invitation link via WhatsApp, text, or email. Anyone with the link can participate immediately.',
  },
  {
    icon: Lock,
    title: 'Wait in suspense',
    body: 'See who joined and how many memories are tucked inside — never their words, photos, voices, or videos until midnight.',
  },
  {
    icon: Gift,
    title: 'Experience the reveal',
    body: 'At January 1, 2027 · 12:00 AM IST, the capsule unlocks automatically into a cinematic reveal and living archive.',
  },
];

const CONTRIBUTOR_STEPS = [
  {
    icon: UserCheck,
    title: 'No account required',
    body: 'Contributors step straight into a warm personal invitation, enter their real name, and choose to appear as themselves or Anonymous.',
  },
  {
    icon: BookOpen,
    title: 'Up to six thoughtful memories',
    body: 'Create written letters, photo stories (up to 10 captioned photos), voice notes (up to 3 min), short videos (up to 60s), future promises, or inside jokes.',
  },
  {
    icon: Lock,
    title: 'Draft, edit & return anytime',
    body: 'Every contributor receives a private continuation link so they can pause, save drafts, and polish their memories before the deadline.',
  },
];

export function HowItWorksPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow className="text-[#806B52]">How It Works</Eyebrow>
          <h1 className="mt-3 font-serif-display text-4xl font-normal tracking-tight sm:text-5xl">
            Designed to feel like opening a gift from the people who love you.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#5C4F40]">
            Whether you are gathering memories for yourself or contributing to someone else’s capsule, every step is calm, private, and effortless.
          </p>
        </div>

        {/* Creator journey */}
        <section className="mt-20">
          <h2 className="font-serif-display text-2xl sm:text-3xl">The Creator’s Journey</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {CREATOR_STEPS.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="surface-letter rounded-3xl border border-[#806B52]/16 p-7"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E9DFCD] text-[#806B52]">
                  <step.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-serif-display text-xl">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C4F40]">{step.body}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Contributor journey */}
        <section className="mt-20">
          <h2 className="font-serif-display text-2xl sm:text-3xl">The Contributor’s Journey</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {CONTRIBUTOR_STEPS.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="rounded-3xl border border-[#806B52]/18 bg-[#FCF9F2] p-7"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#101522] text-[#C9A66B]">
                  <step.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-5 font-serif-display text-xl">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C4F40]">{step.body}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* New Year 2027 schedule note */}
        <section className="mt-20 rounded-[2rem] border border-[#C9A66B]/30 bg-[#101522] p-8 text-[#F5F0E6] sm:p-12">
          <Eyebrow>New Year 2027 Schedule</Eyebrow>
          <div className="mt-6 grid gap-8 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#F5F0E6]/55">Collection Deadline</p>
              <p className="mt-1 font-serif-display text-2xl text-[#E8CFA1]">
                December 31, 2026 · 11:59 PM IST
              </p>
              <p className="mt-2 text-sm text-[#F5F0E6]/70">
                The capsule automatically seals at the deadline. Early manual sealing is disabled so nobody misses their chance.
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#F5F0E6]/55">Scheduled Reveal</p>
              <p className="mt-1 font-serif-display text-2xl text-[#E8CFA1]">
                January 1, 2027 · 12:00 AM IST
              </p>
              <p className="mt-2 text-sm text-[#F5F0E6]/70">
                Unlocks automatically on the server even if no one has the site open. Return anytime to revisit your living memory archive.
              </p>
            </div>
          </div>
          <div className="mt-8">
            <Button variant="gold" size="lg" onClick={() => navigate('/create')}>
              Create Your Time Capsule
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter tone="light" />
    </div>
  );
}
