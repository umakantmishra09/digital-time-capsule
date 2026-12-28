import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Lock,
  Sparkles,
  Users,
  Heart,
  Clock,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import {
  CHEEKY_QUIPS,
  MEMORY_TYPES,
  NEW_YEAR_2027_REVEAL_UTC,
  OCCASIONS,
  PLAYFUL_STORY_DIALOGUE,
} from '@/lib/constants';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { Starfield } from '@/components/brand/Starfield';
import {
  DoodleHeart,
  DoodleLoopArrow,
  DoodleSparkle,
  PostageStamp,
  StickerBadge,
  WashiTape,
  WaxSealStamp,
} from '@/components/brand/ScrapbookElements';
import { Button } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Badge';
import { CountdownDisplay } from '@/components/CountdownDisplay';
import { MemoryTypeIcon } from '@/components/MemoryIcon';
import { cn } from '@/lib/utils';

export function LandingPage() {
  const navigate = useNavigate();
  const [selectedMemoryId, setSelectedMemoryId] = useState(MEMORY_TYPES[0].id);
  const activeType = MEMORY_TYPES.find((m) => m.id === selectedMemoryId) ?? MEMORY_TYPES[0];

  return (
    <div className="min-h-screen surface-midnight text-[#F5F0E6]">
      <SandboxBanner />
      <SiteHeader tone="dark" />

      {/* HERO */}
      <section className="relative overflow-hidden pb-24 pt-14 sm:pb-32 sm:pt-20">
        <Starfield count={54} />

        {/* Soft golden radial ambient */}
        <div
          aria-hidden="true"
          className="animate-pulse-aura pointer-events-none absolute left-1/2 top-16 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(201,166,107,0.16)_0%,transparent_68%)] blur-3xl"
        />

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-3"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[#F2CC8F]/40 bg-[#F2CC8F]/12 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#F6D88E]">
                <Sparkles className="h-3.5 w-3.5" />
                New Year 2027 Edition
              </span>
              <StickerBadge tone="coral" rotate="rotate-2">
                Zero Likes · Zero Algorithms
              </StickerBadge>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mt-7 font-serif-display text-4xl font-normal leading-[1.08] tracking-tight sm:text-6xl lg:text-[4.15rem]"
            >
              Some moments deserve to{' '}
              <span className="text-gold-shimmer italic">stay forever.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-lg text-base leading-relaxed text-[#FFF9F0]/86 sm:text-lg"
            >
              Gather the people who know your terrible jokes and your quiet wins. Lock their letters, voices, blurry photos &amp; inside jokes inside one capsule — and unwrap them together at midnight.
            </motion.p>

            <p className="mt-3 font-hand text-2xl text-[#F2CC8F]">
              “No cringe LinkedIn vibes. Just actual humans who love you.”
            </p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Button variant="gold" size="lg" onClick={() => navigate('/create')}>
                Create Your Time Capsule
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outlineLight"
                size="lg"
                onClick={() => navigate('/how-it-works')}
              >
                Discover How It Works
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.48, duration: 0.8 }}
              className="mt-8 flex flex-wrap items-center gap-6 text-xs text-[#F5F0E6]/58"
            >
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#C9A66B]" />
                Sealed until Jan 1, 2027 · 12:00 AM IST
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#C9A66B]" />
                No account needed for friends
              </span>
            </motion.div>
          </div>

          {/* Bespoke heirloom hero visual styled as a taped keepsake polaroid */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1.0, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="relative lg:col-span-6"
          >
            <div className="relative mx-auto max-w-xl">
              <div className="absolute -inset-6 rounded-[2.5rem] bg-[radial-gradient(circle_at_60%_40%,rgba(242,204,143,0.28),rgba(224,122,95,0.12)_50%,transparent_70%)] blur-2xl" />

              {/* Floating scrapbook stickers around the polaroid */}
              <div className="pointer-events-none absolute -right-4 -top-5 z-20 animate-float-slow">
                <PostageStamp label="2027" sublabel="SPECIAL DELIVERY" />
              </div>
              <div className="pointer-events-none absolute -bottom-5 -left-4 z-20 animate-wiggle-soft">
                <WaxSealStamp text="NO PEEK" subtext="UNTIL JAN 1" />
              </div>
              <div className="pointer-events-none absolute -left-3 top-6 z-20 hidden sm:block">
                <DoodleSparkle color="#F2CC8F" className="h-8 w-8" />
              </div>

              <div className="polaroid-frame relative rotate-[1.4deg] rounded-2xl transition-transform duration-500 hover:rotate-0">
                <WashiTape color="coral" className="absolute -top-3 left-12 -rotate-3" />
                <WashiTape color="gold" className="absolute -top-2.5 right-16 rotate-6 w-20" />
                <div className="relative overflow-hidden rounded-xl">
                  <img
                    src="/images/hero-capsule.jpg"
                    alt="Brass and glass heirloom digital time capsule glowing gently beside wax-sealed letters"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121A30]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 flex items-center gap-2">
                    <StickerBadge tone="sage" rotate="-rotate-2">
                      100% tear-risk
                    </StickerBadge>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between px-2 text-[#2A211B]">
                  <p className="font-hand text-2xl sm:text-[1.7rem]">
                    “Open when midnight hits… bring snacks.”
                  </p>
                  <DoodleHeart color="#D97585" className="h-6 w-6 shrink-0" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Live countdown band */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7 }}
          className="relative z-10 mx-auto mt-20 max-w-4xl px-4 sm:px-6"
        >
          <div className="rounded-[2rem] border border-[#C9A66B]/20 bg-[#171E2D]/58 px-5 py-8 backdrop-blur-md sm:px-10 sm:py-10">
            <CountdownDisplay
              targetIso={NEW_YEAR_2027_REVEAL_UTC}
              label="Time until New Year 2027 Capsules Unlock (IST)"
              tone="dark"
            />
          </div>
        </motion.div>
      </section>

      {/* WARM PAPER STORY CHAPTERS */}
      <section className="surface-paper py-24 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow className="text-[#806B52]">How It Unfolds</Eyebrow>
            <h2 className="mt-3 font-serif-display text-3xl font-normal tracking-tight text-[#2A231B] sm:text-5xl">
              A place where people leave pieces of themselves.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#5C4F40]">
              Not a file folder. Not a social feed. A private heirloom crafted by the people who know you best.
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Create & Invite',
                copy: 'Design a personal capsule in minutes and send one quiet link to your friends, family, or partner. No apps to download.',
                icon: Sparkles,
              },
              {
                step: '02',
                title: 'Gather in Secret',
                copy: 'Without needing an account, everyone leaves letters, photos, voice notes, short videos, promises, or inside jokes — completely hidden from you.',
                icon: Lock,
              },
              {
                step: '03',
                title: 'Unwrap at Midnight',
                copy: 'When January 1, 2027 arrives, your capsule unlocks automatically into a cinematic reveal and a living memory archive.',
                icon: Heart,
              },
            ].map((chapter, idx) => (
              <motion.div
                key={chapter.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.65, delay: idx * 0.1 }}
                className="surface-letter group rounded-[1.75rem] border border-[#806B52]/16 p-8 transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif-display text-3xl italic text-[#C9A66B]">
                    {chapter.step}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E9DFCD] text-[#806B52]">
                    <chapter.icon className="h-4 w-4" />
                  </span>
                </div>
                <h3 className="mt-6 font-serif-display text-2xl text-[#2A231B]">
                  {chapter.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5C4F40]">
                  {chapter.copy}
                </p>
              </motion.div>
            ))}
          </div>

          {/* PLAYFUL STORYLINE DIALOGUE: Behind the scenes in the group chat */}
          <div className="mt-20 grid items-center gap-10 rounded-[2.5rem] border-2 border-dashed border-[#E8A598]/70 bg-[#FFFCF6]/85 p-7 shadow-[0_20px_50px_-28px_rgba(224,122,95,0.28)] sm:p-11 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-2">
                <StickerBadge tone="plum" rotate="-rotate-2">
                  Actual storyline*
                </StickerBadge>
                <span className="text-[10px] text-[#7D6249]">*probably your friends</span>
              </div>
              <h2 className="mt-4 font-serif-display text-3xl font-normal leading-tight text-[#2A211B] sm:text-4xl">
                Meanwhile, in the secret group chat without you…
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5F4E40]">
                Half of them will get unexpectedly emotional. One will send a blurry photo from 2022. Another will expose the inside joke you swore stayed in that auto-rickshaw.
              </p>
              <div className="mt-5 flex items-center gap-2 text-[#D96B4F]">
                <DoodleLoopArrow color="#E07A5F" className="h-9 w-14" />
                <span className="font-hand text-xl">100% worth the wait!</span>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {CHEEKY_QUIPS.map((q) => (
                  <span
                    key={q}
                    className="rounded-full border border-[#E8D9C0] bg-[#FFF7EC] px-3 py-1 text-[11px] text-[#5F4E40]"
                  >
                    {q}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3.5 lg:col-span-7">
              {PLAYFUL_STORY_DIALOGUE.map((msg, i) => (
                <motion.div
                  key={msg.speaker + i}
                  initial={{ opacity: 0, x: msg.side === 'left' ? -16 : 16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                  className={cn(
                    'flex flex-col',
                    msg.side === 'right' ? 'items-end' : 'items-start'
                  )}
                >
                  <div
                    style={{ backgroundColor: msg.color, borderColor: msg.border }}
                    className={cn(
                      'relative max-w-md rounded-2xl border-2 px-4 py-3 shadow-sm',
                      msg.side === 'right' ? 'rounded-br-sm' : 'rounded-bl-sm'
                    )}
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-xs font-bold text-[#2A211B]">{msg.speaker}</span>
                      <span className="text-[10px] text-[#7D6249]">{msg.role}</span>
                    </div>
                    <p className="mt-1 text-sm leading-snug text-[#2A211B]">{msg.text}</p>
                    <p className="mt-1 text-right text-[9px] text-[#7D6249]/80">{msg.time}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Interactive 6 Memory Types Showcase */}
          <div className="mt-24 grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Eyebrow className="text-[#D96B4F]">The Memory Studio</Eyebrow>
              <h2 className="mt-3 font-serif-display text-3xl font-normal leading-tight text-[#2A211B] sm:text-4xl">
                Six playful ways to say “I still remember you.”
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5F4E40]">
                Each contributor gets <strong>6 memory slots</strong> — yes, enough for one of <em>every</em> type, including the unhinged <strong>Inside Joke</strong>. Tap any card to peek inside.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-3">
                {MEMORY_TYPES.map((type) => {
                  const selected = type.id === selectedMemoryId;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setSelectedMemoryId(type.id)}
                      style={
                        selected
                          ? { backgroundColor: type.accentHex, borderColor: type.accentHex }
                          : { backgroundColor: type.softBg, borderColor: type.borderHex }
                      }
                      className={cn(
                        'flex items-center gap-2.5 rounded-2xl border-2 px-4 py-3 text-left text-sm font-medium transition-all hover:-translate-y-0.5',
                        selected ? 'text-white shadow-lg' : 'text-[#2A211B]'
                      )}
                    >
                      <MemoryTypeIcon
                        type={type.id}
                        className={cn('h-4 w-4 shrink-0', selected ? 'text-white' : '')}
                      />
                      <span className="truncate">{type.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              <motion.div
                key={activeType.id}
                initial={{ opacity: 0, y: 14, rotate: -0.5 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  backgroundColor: activeType.softBg,
                  borderColor: activeType.borderHex,
                }}
                className="relative rounded-[2rem] border-2 p-8 pt-10 shadow-[0_20px_50px_-24px_rgba(42,33,27,0.28)] sm:p-10"
              >
                <WashiTape
                  color={activeType.tapeColor}
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2"
                />
                <StickerBadge
                  tone={activeType.tapeColor}
                  rotate="rotate-3"
                  className="absolute right-6 top-6"
                >
                  {activeType.sticker}
                </StickerBadge>

                <div className="flex items-center gap-3 pr-24">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFFCF6] shadow-sm"
                    style={{ color: activeType.accentHex }}
                  >
                    <MemoryTypeIcon type={activeType.id} className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="font-serif-display text-2xl text-[#2A211B]">{activeType.label}</h3>
                    <p
                      className="font-editorial text-base italic font-medium"
                      style={{ color: activeType.accentHex }}
                    >
                      {activeType.tagline}
                    </p>
                  </div>
                </div>
                <p className="mt-5 text-sm leading-relaxed text-[#5F4E40]">
                  {activeType.description}
                </p>
                <p className="mt-2 font-hand text-xl text-[#2A211B]">
                  “{activeType.wittyNote}”
                </p>

                <div className="mt-7 space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7D6249]">
                    Gentle Prompts Inside
                  </p>
                  {activeType.prompts.slice(0, 3).map((prompt) => (
                    <div
                      key={prompt.text}
                      className="rounded-2xl border border-white bg-[#FFFCF6]/88 px-5 py-4 shadow-sm"
                    >
                      <p className="font-editorial text-lg text-[#2A211B]">“{prompt.text}”</p>
                      <p className="mt-1 text-xs text-[#7D6249]">{prompt.helper}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* PRIVACY PROMISE & OCCASIONS */}
      <section className="surface-midnight relative overflow-hidden py-24 sm:py-28">
        <Starfield count={36} />
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Eyebrow>Built on Trust</Eyebrow>
              <h2 className="mt-3 font-serif-display text-3xl font-normal leading-tight sm:text-5xl">
                Even you cannot peek before the reveal.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#F5F0E6]/72">
                Surprise is half the magic. While your capsule is open for contributions, you can see who has joined and how many memories are tucked inside — never a single word, photograph, or voice note until the server confirms unlock time.
              </p>
              <ul className="mt-7 space-y-3 text-sm text-[#F5F0E6]/82">
                {[
                  'Private storage with short-lived signed URLs after reveal',
                  'Server-enforced Row Level Security blocking pre-reveal reads',
                  'No manual early sealing — the deadline is sacred',
                  'Contributors choose real name or Anonymous display',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A66B]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-[2rem] border border-[#C9A66B]/22 bg-[#171E2D]/78 p-8 backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-[#F5F0E6]/10 pb-4">
                  <span className="font-serif-display text-xl">Evergreen Editions</span>
                  <Clock className="h-4 w-4 text-[#C9A66B]" />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#F5F0E6]/62">
                  Launching with New Year 2027 — architected for every milestone worth remembering.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {OCCASIONS.map((occ) => (
                    <span
                      key={occ.id}
                      className={cn(
                        'rounded-full border px-3.5 py-1.5 text-xs',
                        occ.availableInMvp
                          ? 'border-[#C9A66B] bg-[#C9A66B]/18 font-medium text-[#F5E1BA]'
                          : 'border-[#F5F0E6]/14 bg-white/5 text-[#F5F0E6]/60'
                      )}
                    >
                      {occ.label}
                      {occ.availableInMvp ? ' · Open Now' : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Closing Emotional CTA */}
          <div className="relative mt-24 overflow-hidden rounded-[2.5rem] border border-[#F2CC8F]/30 bg-gradient-to-br from-[#1C2744] via-[#272039] to-[#121A30] px-6 py-16 text-center shadow-[0_32px_90px_-30px_rgba(0,0,0,0.8)] sm:px-12">
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#E07A5F]/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-[#F2CC8F]/20 blur-3xl" />
            <div className="relative z-10">
              <div className="flex justify-center">
                <StickerBadge tone="coral" rotate="-rotate-2">
                  Psst… December 31 is coming fast
                </StickerBadge>
              </div>
              <p className="mt-4 font-hand text-3xl text-[#F2CC8F]">
                For the days they need proof they actually mattered
              </p>
              <h2 className="mx-auto mt-2 max-w-2xl font-serif-display text-3xl font-normal tracking-tight sm:text-5xl">
                Start the secret before midnight sneaks up.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#FFF9F0]/78">
                Even you can’t peek. Yes, we tested this on ourselves. Yes, it hurt. Collection closes Dec 31, 2026 at 11:59 PM IST.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Button variant="gold" size="lg" onClick={() => navigate('/create')}>
                  Create Your Time Capsule
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Link
                  to="/auth"
                  className="inline-flex h-13 items-center rounded-full border border-[#FFF9F0]/22 px-7 text-sm text-[#FFF9F0]/88 transition hover:border-[#F2CC8F]/60 hover:text-[#FFF9F0]"
                >
                  Already have a capsule? Sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter tone="dark" />
    </div>
  );
}
