export type VideoFormat = '9:16' | '16:9';
export type VoicePreference = 'elevenlabs' | 'own-mp3';

export interface PilotIntakeAddonLine {
  label: string;
  price: number;
}

export interface PilotIntakeInput {
  packageName: string;
  scriptOrTopic: string;
  format: VideoFormat;
  voicePreference: VoicePreference;
  brandColor: string;
  addons?: PilotIntakeAddonLine[];
  estimatedTotal?: string;
  turnaroundLabel?: string;
}

export interface IntakeValidationResult {
  valid: boolean;
  errors: {
    scriptOrTopic?: string;
    brandColor?: string;
  };
}

export const VOICE_LABELS: Record<VoicePreference, string> = {
  elevenlabs: 'ElevenLabs Studio Voiceover (included)',
  'own-mp3': 'I will provide my own MP3 voiceover',
};

export const FORMAT_LABELS: Record<VideoFormat, string> = {
  '9:16': '9:16 Vertical Short (35-45s)',
  '16:9': '16:9 Horizontal Long-Form (4-6 min)',
};

export const BRAND_COLOR_PRESETS = [
  'Amber Gold (#F59E0B)',
  'Crisp White + Black',
  'Sky Cyan',
  'Match 3D Scene Palette',
] as const;

export function validatePilotIntake(
  input: PilotIntakeInput
): IntakeValidationResult {
  const errors: IntakeValidationResult['errors'] = {};
  const trimmedScript = input.scriptOrTopic.trim();

  if (trimmedScript.length < 10) {
    errors.scriptOrTopic =
      'Please enter your script excerpt or topic (at least 10 characters).';
  }

  if (input.brandColor.trim().length > 60) {
    errors.brandColor = 'Keep brand color notes under 60 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatPilotIntakeMessage(input: PilotIntakeInput): string {
  const cleanScript =
    input.scriptOrTopic.trim() || '[Paste your finalized script or topic here]';
  const cleanColor =
    input.brandColor.trim() || 'Match 3D Scene Palette';
  const packageLabel = input.packageName.trim() || 'Pilot 3D Short ($69)';

  const lines = [
    `Hi ApexFrame 3D Studio, I would like to book: ${packageLabel}`,
    '',
    `1. Script or Topic: ${cleanScript}`,
    `2. Format: ${FORMAT_LABELS[input.format]}`,
    `3. Voice Preference: ${VOICE_LABELS[input.voicePreference]}`,
    `4. Brand / Caption Color: ${cleanColor}`,
  ];

  if (input.addons && input.addons.length > 0) {
    const addonSummary = input.addons
      .map((addon) => `${addon.label} (+$${addon.price})`)
      .join(', ');
    lines.push(`5. Add-Ons: ${addonSummary}`);
  }

  if (input.estimatedTotal) {
    const turnaroundPart = input.turnaroundLabel
      ? ` | Target: ${input.turnaroundLabel}`
      : '';
    lines.push(`Estimated Quote: ${input.estimatedTotal}${turnaroundPart}`);
  }

  lines.push(
    '',
    'Please let me know if this fits the stylized 3D pipeline so we can start with the PayPal Goods & Services invoice.'
  );

  return lines.join('\n');
}

export const BANNED_BUZZWORDS = [
  'elevate',
  'seamless',
  'game-changer',
  'robust',
  'delve',
  'unlock',
] as const;

export function auditCopyDiscipline(text: string): string[] {
  const violations: string[] = [];

  if (text.includes('\u2014')) {
    violations.push('Contains forbidden em-dash');
  }
  if (text.includes('--')) {
    violations.push('Contains forbidden double hyphen');
  }

  const lower = text.toLowerCase();
  for (const word of BANNED_BUZZWORDS) {
    const pattern = new RegExp(`\\b${word}\\b`, 'i');
    if (pattern.test(lower)) {
      violations.push(`Contains banned buzzword: ${word}`);
    }
  }

  return violations;
}
