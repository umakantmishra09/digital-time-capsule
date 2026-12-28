import type {
  MemoryCategory,
  MemoryType,
  OccasionType,
  ThemePresetId,
} from '@/types';

// New Year 2027 edition schedule (Asia/Kolkata IST = UTC+05:30)
// Collection deadline: December 31, 2026, 11:59 PM IST -> 2026-12-31T18:29:00.000Z
// Reveal:              January 1, 2027, 12:00 AM IST  -> 2026-12-31T18:30:00.000Z
export const NEW_YEAR_2027_TIMEZONE = 'Asia/Kolkata';
export const NEW_YEAR_2027_SEAL_UTC = '2026-12-31T18:29:00.000Z';
export const NEW_YEAR_2027_REVEAL_UTC = '2026-12-31T18:30:00.000Z';

export const UPLOAD_LIMITS = {
  // 6 memories — one for EVERY memory type, including Inside Joke!
  maxMemoriesPerContributor: 6,
  maxPhotosPerMemory: 10,
  maxPhotoBytes: Number(import.meta.env.VITE_MAX_PHOTO_MB || 10) * 1024 * 1024,
  maxAudioBytes: Number(import.meta.env.VITE_MAX_AUDIO_MB || 15) * 1024 * 1024,
  maxVideoBytes: Number(import.meta.env.VITE_MAX_VIDEO_MB || 50) * 1024 * 1024,
  maxAudioSeconds: 180, // 3 minutes
  maxVideoSeconds: 60, // 60 seconds
};

export const MEMORY_CATEGORIES: MemoryCategory[] = [
  'Friendship',
  'Love',
  'Family',
  'Adventure',
  'Funny moments',
  'Gratitude',
  'Growth',
  'Memories',
  'Future',
  'Other',
];

export interface MemoryTypeConfig {
  id: MemoryType;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  sticker: string;
  wittyNote: string;
  accentHex: string;
  softBg: string;
  borderHex: string;
  tapeColor: 'coral' | 'gold' | 'sage' | 'sky' | 'blush' | 'plum';
  tiltClass: string;
  prompts: { text: string; helper: string }[];
}

export const MEMORY_TYPES: MemoryTypeConfig[] = [
  {
    id: 'written',
    label: 'Written Message',
    shortLabel: 'Letter',
    tagline: 'Words meant to be reread with chai',
    description: 'A heartfelt note, a tiny pep talk, or the compliment you never say out loud.',
    sticker: 'Handle w/ tissues',
    wittyNote: 'Zero “hope this email finds you well” energy allowed.',
    accentHex: '#D96B4F',
    softBg: '#FDEEE7',
    borderHex: '#F0BFA9',
    tapeColor: 'coral',
    tiltClass: '-rotate-[0.6deg]',
    prompts: [
      {
        text: 'What is one moment with this person you will never forget?',
        helper: 'Paint the scene — the light, the snacks, the chaos.',
      },
      {
        text: 'What have you always wanted to tell them (without making it awkward)?',
        helper: 'Speak straight from the heart. We won’t tell them you got emotional.',
      },
      {
        text: 'What makes this person quietly irreplaceable?',
        helper: 'Small habits, weird texts, and how they always show up.',
      },
      {
        text: 'If they read this on a really rough Tuesday, what should they remember?',
        helper: 'Leave warmth, truth, and a gentle reminder they are loved.',
      },
    ],
  },
  {
    id: 'photo',
    label: 'Photograph Memory',
    shortLabel: 'Photos',
    tagline: 'Blurry pics > posed pics. Always.',
    description: 'Up to 10 photos, each paired with the honest caption behind the frame.',
    sticker: 'Core memory',
    wittyNote: 'Yes, the accidentally zoomed-in 0.5x selfie counts.',
    accentHex: '#C98A2E',
    softBg: '#FDF5E1',
    borderHex: '#EED190',
    tapeColor: 'gold',
    tiltClass: 'rotate-[0.7deg]',
    prompts: [
      {
        text: 'What is actually happening in this photograph?',
        helper: 'Include the embarrassing detail right outside the crop.',
      },
      {
        text: 'Why does this frame still make you smile?',
        helper: 'Tell the story hiding behind the shutter click.',
      },
      {
        text: 'What do you remember most vividly about that day?',
        helper: 'A song playing, the weather, who lost their keys.',
      },
    ],
  },
  {
    id: 'voice',
    label: 'Voice Message',
    shortLabel: 'Voice',
    tagline: 'Warmth only your voice can hold',
    description: 'Record right in your browser or upload an audio clip (up to 3 minutes).',
    sticker: 'Press play · smile',
    wittyNote: 'Half-asleep rambles & uncontrollable giggles encouraged.',
    accentHex: '#4E7FA3',
    softBg: '#EBF3FA',
    borderHex: '#ADC7DD',
    tapeColor: 'sky',
    tiltClass: '-rotate-[0.4deg]',
    prompts: [
      {
        text: 'What would you like them to hear in your actual voice?',
        helper: 'A wish, a gentle reminder, or your worst happy-new-year impression.',
      },
      {
        text: 'Is there something way easier to say than type?',
        helper: 'Take a breath and say it simply — up to 3 minutes.',
      },
      {
        text: 'Leave them a midnight greeting for January 1, 2027.',
        helper: 'Imagine them pressing play on a quiet evening with headphones on.',
      },
    ],
  },
  {
    id: 'video',
    label: 'Video Memory',
    shortLabel: 'Video',
    tagline: 'Pure unfiltered motion & laughter',
    description: 'Upload a short clip (up to 60 seconds) worth replaying years from now.',
    sticker: 'Director’s cut',
    wittyNote: 'Oscar nomination optional. Honesty mandatory.',
    accentHex: '#BA5B6B',
    softBg: '#FCEEF1',
    borderHex: '#E9BAC3',
    tapeColor: 'blush',
    tiltClass: 'rotate-[0.5deg]',
    prompts: [
      {
        text: 'Share a short glimpse, toast, or chaotic clip straight from the heart.',
        helper: 'Unpolished and slightly shaky always beats rehearsed.',
      },
      {
        text: 'Capture a place, a smile, or a familiar ritual meant just for them.',
        helper: 'Keep it under 60 seconds — short & unforgettable.',
      },
    ],
  },
  {
    id: 'promise',
    label: 'Future Promise',
    shortLabel: 'Promise',
    tagline: 'A pinky swear folded into tomorrow',
    description: 'A dream, a pact, or the trip you two keep “definitely planning next month.”',
    sticker: 'Pinky swear 2027',
    wittyNote: 'Yes, screenshots will be kept for accountability.',
    accentHex: '#4F866D',
    softBg: '#EAF5EF',
    borderHex: '#A7CEBA',
    tapeColor: 'sage',
    tiltClass: '-rotate-[0.5deg]',
    prompts: [
      {
        text: 'What do you solemnly promise to finally do together?',
        helper: 'That trip, café, or late-night drive you’ve rescheduled 14 times.',
      },
      {
        text: 'Where should you both be in five years?',
        helper: 'Write a tender pact to laugh at and celebrate together.',
      },
      {
        text: 'What part of your bond will you always protect?',
        helper: 'Something steady no matter how wildly life shifts.',
      },
    ],
  },
  {
    id: 'inside_joke',
    label: 'Inside Joke',
    shortLabel: 'Inside Joke',
    tagline: 'Strictly unexplainable to normal humans',
    description: 'The absurd incident nobody else gets — preserved before the legend fades.',
    sticker: 'Certified chaos',
    wittyNote: 'If an outsider reads this and stares blankly, you nailed it.',
    accentHex: '#7D4E7B',
    softBg: '#F4ECF5',
    borderHex: '#D1B3D0',
    tapeColor: 'plum',
    tiltClass: 'rotate-[0.9deg]',
    prompts: [
      {
        text: 'What single phrase makes you both instantly lose it?',
        helper: 'Drop the cue word first, then defend yourselves in court.',
      },
      {
        text: 'What is the completely unhinged story behind this joke?',
        helper: 'Walk through the exact timeline of questionable decisions.',
      },
      {
        text: 'Would anyone else understand this? (Probably not.)',
        helper: 'Celebrate the secret dialect only the two of you speak.',
      },
    ],
  },
];

export const MEMORY_TYPE_MAP = Object.fromEntries(
  MEMORY_TYPES.map((m) => [m.id, m])
) as Record<MemoryType, MemoryTypeConfig>;

export interface ThemePresetConfig {
  id: ThemePresetId;
  name: string;
  subtitle: string;
  gradient: string;
  accent: string;
  swatch: string;
  badgeText: string;
}

export const THEME_PRESETS: ThemePresetConfig[] = [
  {
    id: 'midnight_gold',
    name: 'Midnight & Gold',
    subtitle: 'Starlit fireworks & cozy lanterns',
    gradient:
      'radial-gradient(circle at 75% 22%, rgba(242,204,143,0.45) 0%, transparent 45%), radial-gradient(circle at 20% 80%, rgba(224,122,95,0.28) 0%, transparent 50%), linear-gradient(145deg, #121A30 0%, #1C2744 52%, #24213B 100%)',
    accent: '#F2CC8F',
    swatch: '#1C2744',
    badgeText: 'Edition Favorite',
  },
  {
    id: 'warm_ivory',
    name: 'Sunny Scrapbook',
    subtitle: 'Cream paper, coral & afternoon sun',
    gradient:
      'radial-gradient(circle at 82% 20%, rgba(224,122,95,0.3) 0%, transparent 46%), radial-gradient(circle at 18% 85%, rgba(242,204,143,0.42) 0%, transparent 52%), linear-gradient(145deg, #FFF7EC 0%, #F7E8D2 58%, #F0D6C0 100%)',
    accent: '#D96B4F',
    swatch: '#F7E8D2',
    badgeText: 'Playful Warmth',
  },
  {
    id: 'autumn_amber',
    name: 'Chai & Polaroids',
    subtitle: 'Golden-hour warmth & nostalgia',
    gradient:
      'radial-gradient(circle at 68% 28%, rgba(232,168,56,0.48) 0%, transparent 48%), radial-gradient(circle at 18% 82%, rgba(186,91,107,0.34) 0%, transparent 52%), linear-gradient(145deg, #3A261E 0%, #593928 52%, #2C1E1B 100%)',
    accent: '#F2CC8F',
    swatch: '#593928',
    badgeText: 'Cozy Film',
  },
  {
    id: 'twilight_rose',
    name: 'Blush Dusk',
    subtitle: 'Cotton-candy sky & secret letters',
    gradient:
      'radial-gradient(circle at 75% 22%, rgba(232,165,152,0.48) 0%, transparent 48%), radial-gradient(circle at 22% 85%, rgba(125,78,123,0.52) 0%, transparent 55%), linear-gradient(145deg, #2B2038 0%, #44314F 55%, #231B2D 100%)',
    accent: '#F2B8A8',
    swatch: '#44314F',
    badgeText: 'Sweet & Poetic',
  },
];

export const THEME_PRESET_MAP = Object.fromEntries(
  THEME_PRESETS.map((t) => [t.id, t])
) as Record<ThemePresetId, ThemePresetConfig>;

export const OCCASIONS: { id: OccasionType; label: string; availableInMvp: boolean }[] = [
  { id: 'new_year_2027', label: 'New Year 2027', availableInMvp: true },
  { id: 'birthday', label: 'Birthday', availableInMvp: false },
  { id: 'friendship', label: 'Friendship', availableInMvp: false },
  { id: 'anniversary', label: 'Anniversary', availableInMvp: false },
  { id: 'farewell', label: 'Farewell', availableInMvp: false },
  { id: 'graduation', label: 'Graduation', availableInMvp: false },
  { id: 'wedding', label: 'Wedding', availableInMvp: false },
  { id: 'family', label: 'Family Memories', availableInMvp: false },
  { id: 'long_distance', label: 'Long-Distance', availableInMvp: false },
  { id: 'milestone', label: 'Personal Milestone', availableInMvp: false },
  { id: 'self_future', label: 'Future Self', availableInMvp: false },
];

export const PLAYFUL_STORY_DIALOGUE = [
  {
    speaker: 'Ananya',
    role: 'Best friend since college',
    side: 'left' as const,
    color: '#FDEEE7',
    border: '#F0BFA9',
    text: 'Wait… if we actually write honest things, will they cry?',
    time: '11:41 PM',
  },
  {
    speaker: 'Kabir',
    role: 'Emotionally sarcastic',
    side: 'right' as const,
    color: '#EBF3FA',
    border: '#ADC7DD',
    text: 'Bro, they cried at a dog food commercial last Thursday. So yes.',
    time: '11:42 PM',
  },
  {
    speaker: 'Meera',
    role: 'Keeper of receipts',
    side: 'left' as const,
    color: '#F4ECF5',
    border: '#D1B3D0',
    text: 'Perfect. I’m balancing it with the samosa incident inside joke & 3 terrible photos.',
    time: '11:43 PM',
  },
  {
    speaker: 'Ananya',
    role: 'Best friend since college',
    side: 'right' as const,
    color: '#EAF5EF',
    border: '#A7CEBA',
    text: 'And they literally cannot peek until Jan 1. I love technology.',
    time: '11:44 PM',
  },
];

export const CHEEKY_QUIPS = [
  '100% drama-free. 100% tear-risk.',
  'No algorithm. No likes. Just actual love.',
  'Saved tighter than your embarrassing 2018 photos.',
  'Your friend has zero clues. Act innocent.',
];

export function buildDefaultInvitationMessage(ownerName: string, title: string): string {
  const name = ownerName.trim() || 'I';
  const safeTitle = title.trim() || 'our 2027 time capsule';
  return `Hey favourite human — before this wild year slips away, ${name === 'I' ? 'I am' : `${name} is`} hiding pieces of the people who made it unforgettable inside "${safeTitle}".\n\nLeave a heartfelt note, a questionable photo, a chaotic voice message, a short video, a 2027 promise, or that inside joke nobody else understands. Nothing opens until midnight on Jan 1, 2027 — so say the real stuff!`;
}
