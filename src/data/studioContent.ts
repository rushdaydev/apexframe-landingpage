export type StudioImageKey = 'showreel' | 'honda' | 'coffee' | 'airport';

export const STUDIO_CONTACT = {
  brandName: 'ApexFrame 3D',
  fullBrandName: 'ApexFrame 3D Studio',
  redditHandle: 'u/rusdaii',
  redditProfileUrl: 'https://www.reddit.com/user/rusdaii/',
  redditReviewsUrl: 'https://www.reddit.com/user/rusdaii/comments/',
  email: 'hi@rushday.dev',
  mailtoUrl: 'mailto:hi@rushday.dev?subject=ApexFrame%203D%20Pilot%20Short%20Inquiry',
};

export const HERO_CONTENT = {
  badge: 'Local Three.js + Remotion 3D Studio',
  headline: 'Stylized 3D Storytelling Videos Without AI Flicker.',
  subcopy:
    'Send your finished script and get a 1080p stylized 3D video (miniature dioramas and sunlit outdoor worlds) with consistent characters, ElevenLabs voiceover, SFX, and word-synced captions in 48 hours.',
  primaryCta: 'Book a $69 Pilot Short',
  secondaryCta: 'Watch Samples',
  showreelEmbedUrl: 'https://www.youtube.com/embed/VjpaUZZDHpU',
  showreelTitle: '35s Studio Showreel',
  showreelPosterKey: 'showreel' as StudioImageKey,
  showreelPosterAlt:
    'Stylized 3D miniature neighborhood diorama from the ApexFrame 3D 35-second studio showreel featuring two houses, vehicles, characters, and storytelling callouts',
  showreelDuration: '0:35',
  showreelFormatLabel: '1080p 60fps Three.js + Remotion Showreel',
  proofItems: [
    { id: 'delivery', label: '48h Short Delivery', icon: 'clock' as const },
    { id: 'format', label: '16:9 + 9:16 Dual-Format', icon: 'layers' as const },
    { id: 'payment', label: 'PayPal Goods & Services', icon: 'shield' as const },
  ],
};

export const SAMPLES_CONTENT = {
  heading: 'Interactive Sample Work',
  subtitle:
    'Every frame is built and rendered locally in Three.js and Remotion. Characters, props, and lighting stay consistent from shot one to the final cut.',
  tabs: {
    showreel: {
      value: 'showreel',
      label: '35s Studio Showreel',
      embedUrl: 'https://www.youtube.com/embed/VjpaUZZDHpU',
      title: '35s Studio Showreel',
      posterKey: 'showreel' as StudioImageKey,
      posterAlt:
        'Stylized 3D miniature neighborhood diorama thumbnail from the ApexFrame 3D 35-second studio showreel',
      durationLabel: '0:35',
      formatLabel: '16:9 + 9:16 Studio Montage',
      caption:
        'Built with our local Three.js + Remotion 3D pipeline. Zero AI morphing, zero credit-burning retries, and repeatable camera moves across every scene.',
      specs: ['1080p 60fps master', 'Deterministic 3D sets', 'Word-synced captions'],
    },
    live3d: {
      value: 'live3d',
      label: 'Live 3D Set',
      title: 'Coffee Shop Decoy Trap (Interactive Three.js Diorama)',
      caption:
        'Orbit, zoom, and switch camera angles on a real local Three.js miniature set. Every cup, espresso head, pendant lamp, and light bounce stays locked to true 3D geometry.',
      specs: ['Real-time Three.js WebGL', 'Zero AI flicker', 'Reusable camera presets'],
    },
    short: {
      value: 'short',
      label: 'Dual-Format 9:16 Short',
      embedUrl: 'https://www.youtube.com/embed/FgKUgDrhQRI',
      title: 'Old Honda 37s Dual-Format Short',
      posterKey: 'coffee' as StudioImageKey,
      posterAlt:
        'Stylized 3D cozy miniature diorama frame preview for the 9:16 vertical Short sample',
      durationLabel: '0:37',
      formatLabel: '9:16 Vertical Short',
      caption:
        '37-second Old Honda vertical teaser rendered from the exact same 3D sets as the full 16:9 episode. Reframed for YouTube Shorts, Reels, and TikTok without rebuilding scenes.',
      specs: ['9:16 vertical crop', 'Shared 3D sets', '37s pacing'],
    },
    longform: {
      value: 'longform',
      label: 'Full 16:9 Long-Form',
      featuredEpisode: {
        title: 'Old Honda 16:9 Story Episode',
        runtime: '5:57 runtime',
        badge: 'Scheduled Dec 27',
        watchUrl: 'https://youtu.be/jtCqy3OTqs4',
        imageKey: 'honda' as StudioImageKey,
        imageAlt:
          'Stylized 3D miniature render of a silver 1990s Honda hatchback parked in a sunlit suburban driveway beside a wooden garage',
        summary:
          'Full 5:57 narrative documentary built in stylized 3D worlds with consistent vehicle geometry, ambient sound design, and matching 9:16 teaser.',
      },
      upcomingHeading: 'Upcoming V4 Shorts (Scheduled Dec 28)',
      upcomingShorts: [
        {
          id: 'coffee-shop-decoy-trap',
          title: 'Coffee Shop Decoy Trap',
          worldType: 'Cozy Diorama',
          schedule: 'Scheduled Dec 28',
          imageKey: 'coffee' as StudioImageKey,
          imageAlt:
            'Stylized 3D isometric cutaway diorama of a cozy coffee shop counter with three cup sizes and warm amber pendant lights',
          note: 'Indoor miniature cafe cutaway showing pricing psychology with warm pendant lighting and character reactions.',
        },
        {
          id: 'airport-runway-numbers',
          title: 'Airport Runway Numbers',
          worldType: 'Outdoor Airfield',
          schedule: 'Scheduled Dec 28',
          imageKey: 'airport' as StudioImageKey,
          imageAlt:
            'Stylized 3D sunlit outdoor airfield diorama with painted runway numbers, small propeller airplane, and control tower',
          note: 'Sunlit outdoor airfield world explaining compass headings and runway markings with smooth aerial camera paths.',
        },
      ],
    },
  },
};

export interface PricingTier {
  id: 'pilot' | 'monthly' | 'bundle';
  name: string;
  badge?: string;
  highlighted?: boolean;
  priceMain: string;
  priceUnit: string;
  priceSecondary?: string;
  description: string;
  features: string[];
  ctaLabel: string;
  defaultFormat: '9:16' | '16:9';
}

export const PRICING_CONTENT = {
  heading: 'Launch Pricing',
  intro:
    'You provide the finalized script. Every base package includes full 3D animation, ElevenLabs voiceover (or your own MP3), SFX, word-synced captions, and 1 minor revision round.',
  tiers: [
    {
      id: 'pilot',
      name: 'Pilot 3D Short',
      badge: 'Best Way to Test',
      highlighted: true,
      priceMain: '$69',
      priceUnit: 'one-time',
      description:
        'Test the studio workflow on a single Short with fast turnaround and zero monthly commitment.',
      features: [
        '1x 35-45s 9:16 Short in 1080p',
        '48h delivery from invoice payment',
        'ElevenLabs VO + SFX + word-synced captions included',
        '1 minor revision round included',
      ],
      ctaLabel: 'Start $69 Pilot',
      defaultFormat: '9:16',
    },
    {
      id: 'monthly',
      name: 'Monthly Shorts',
      priceMain: '$499/mo',
      priceUnit: '8 Shorts',
      priceSecondary: 'or $849/mo (15 Shorts)',
      description:
        'Built for faceless channels publishing consistent weekly Shorts with recognizable visual identity.',
      features: [
        'Dedicated custom channel color & caption profile',
        '48h turnaround per video',
        'Priority render queue on 15-Short Growth tier',
        'Consistent recurring 3D characters and sets',
      ],
      ctaLabel: 'Book Monthly Shorts',
      defaultFormat: '9:16',
    },
    {
      id: 'bundle',
      name: 'Dual-Format Bundle',
      priceMain: '$349/pack',
      priceUnit: 'single pack',
      priceSecondary: 'or $1,199/mo for 4 packs',
      description:
        'Pair a full YouTube episode with a vertical promotional teaser cut from the exact same 3D worlds.',
      features: [
        '1x 4-6 min 16:9 Long-Form episode',
        '1 free matching 9:16 Short teaser from the same 3D sets',
        '3-4 day delivery per pack',
        'Full voiceover, SFX, and caption sync included',
      ],
      ctaLabel: 'Book Dual-Format Pack',
      defaultFormat: '16:9',
    },
  ] satisfies PricingTier[],
  addons: [
    {
      id: 'scriptwriting',
      label: 'Scriptwriting from raw idea',
      price: '+$25 Short / +$75 Long-Form',
    },
    {
      id: 'revision',
      label: 'Extra revision',
      price: '+$20 Short / +$50 Long-Form',
    },
    {
      id: 'rush',
      label: 'Rush delivery (<24h)',
      price: '+$30 Short',
    },
  ],
};

export const PROCESS_CONTENT = {
  heading: 'Process & Style Boundary',
  subtitle:
    'Three direct steps from finished script to ready-to-upload 1080p MP4.',
  steps: [
    {
      number: '01',
      title: 'Send Script & Voice',
      detail:
        'Share your finalized script, aspect ratio (9:16 or 16:9), caption color preference, and either your own MP3 voiceover or ElevenLabs voice note.',
    },
    {
      number: '02',
      title: 'Style Check & PayPal Invoice',
      detail:
        'I confirm your topic fits our stylized 3D set library, align on pacing, and send a PayPal Goods & Services invoice before production starts.',
    },
    {
      number: '03',
      title: '1080p Delivery in 48h',
      detail:
        'Receive your finished 1080p render with SFX and word-synced captions within 48 hours for Shorts (3-4 days for Long-Form), plus 1 minor revision round.',
    },
  ],
  styleCallout: {
    title: 'Signature Style & Honest Scope',
    body: 'Signature Style: Stylized Cozy / Pixar-like 3D (indoor dioramas and sunlit outdoor worlds). I do not take photorealistic CGI, live-action VFX, or celebrity likeness projects.',
  },
};

export const REVIEWS_CONTENT = {
  heading: 'Wall of Proof',
  subtitle: 'Verified client reviews and anonymized production records.',
  launchTitle: 'Verified Client Reviews',
  launchNotice:
    'New studio launch. Verified Reddit client comments and anonymized faceless channel case studies are posted here after each completed order.',
  ctaLabel: 'View Reddit Verified Reviews Post',
  slots: [
    {
      id: 'slot-1',
      label: 'Pilot Slot #01',
      detail: 'Reserved for first completed Reddit Pilot Short review and delivery receipt.',
    },
    {
      id: 'slot-2',
      label: 'Faceless Channel Case Study',
      detail: 'Anonymized retention notes and Dual-Format turnaround log added with client permission.',
    },
    {
      id: 'slot-3',
      label: 'Monthly Retainer Log',
      detail: 'Batch delivery timestamps and verified client comment added after first monthly pack.',
    },
  ],
};

export const FAQ_ITEMS = [
  {
    id: 'revisions',
    question: 'What counts as a minor revision vs paid revision?',
    answer:
      'A minor revision covers caption wording fixes, timing tweaks, SFX volume balance, or small color and camera framing adjustments on existing scenes. Rewriting the script, changing the voiceover track after render, or building brand-new 3D sets counts as a paid revision (+$20 Short / +$50 Long-Form).',
  },
  {
    id: 'voiceover',
    question: 'Do I have to use ElevenLabs or can I send my own voiceover?',
    answer:
      'Either works. ElevenLabs narration is included in every base package at no extra charge. If you already record your own voice or work with a voice actor, send a clean MP3 or WAV file and we will animate and caption directly to your audio track.',
  },
  {
    id: 'payment',
    question: 'How does payment work?',
    answer:
      'All orders are billed through PayPal Invoice (Goods & Services) for buyer protection. Payment is 100% upfront for the $69 Pilot Short and monthly retainers, and split 50% upfront / 50% before final delivery on single Long-Form Dual-Format packs.',
  },
  {
    id: 'confidentiality',
    question: 'Can you keep my faceless channel confidential?',
    answer:
      'Yes. Strict confidentiality is standard for every client. Your channel name, niche, and scripts stay private, and anonymized case studies or clips are only shared publicly if you give explicit written permission.',
  },
];

export const CLIMAX_CTA_CONTENT = {
  headline: 'Test 1 Script This Week.',
  subcopy:
    'Fill out the 4-field intake to generate a clean brief you can paste straight into a Reddit DM or email.',
  intakeButton: 'Open 4-Step Pilot Intake',
  redditButton: `DM on Reddit (${STUDIO_CONTACT.redditHandle})`,
  emailButton: `Email (${STUDIO_CONTACT.email})`,
  footerCopyright: '© 2026 ApexFrame 3D Studio. All rights reserved.',
  footerStack: 'Built with Three.js + Remotion',
};
