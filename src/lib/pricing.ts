import type { VideoFormat } from './intake';

export type PackageId =
  | 'pilot'
  | 'monthly-8'
  | 'monthly-15'
  | 'bundle-1'
  | 'bundle-4';

export type AddonId = 'scriptwriting' | 'revision' | 'rush';

export type PackageCategory = 'short' | 'longform';

export interface PackageOption {
  id: PackageId;
  tierId: 'pilot' | 'monthly' | 'bundle';
  name: string;
  shortLabel: string;
  basePrice: number;
  billingSuffix: string;
  unitLabel: string;
  defaultFormat: VideoFormat;
  category: PackageCategory;
  baseTurnaround: string;
}

export interface AddonOption {
  id: AddonId;
  label: string;
  shortLabel: string;
  shortPrice: number;
  longformPrice: number | null;
  priceDisplay: string;
  detail: string;
}

export interface QuoteLineItem {
  id: AddonId;
  label: string;
  price: number;
}

export interface QuoteCalculation {
  packageOption: PackageOption;
  basePrice: number;
  selectedAddons: QuoteLineItem[];
  ineligibleAddons: AddonId[];
  addonsTotal: number;
  totalPrice: number;
  formattedBasePrice: string;
  formattedTotal: string;
  turnaroundLabel: string;
}

export const PACKAGE_CATALOG: Record<PackageId, PackageOption> = {
  pilot: {
    id: 'pilot',
    tierId: 'pilot',
    name: 'Pilot 3D Short',
    shortLabel: 'Pilot 3D Short ($69)',
    basePrice: 69,
    billingSuffix: 'one-time',
    unitLabel: 'one-time',
    defaultFormat: '9:16',
    category: 'short',
    baseTurnaround: '48h delivery',
  },
  'monthly-8': {
    id: 'monthly-8',
    tierId: 'monthly',
    name: 'Monthly Shorts (8 Shorts)',
    shortLabel: 'Monthly Shorts 8x ($499/mo)',
    basePrice: 499,
    billingSuffix: '/mo',
    unitLabel: '8 Shorts / mo',
    defaultFormat: '9:16',
    category: 'short',
    baseTurnaround: '48h per video',
  },
  'monthly-15': {
    id: 'monthly-15',
    tierId: 'monthly',
    name: 'Monthly Shorts (15 Shorts)',
    shortLabel: 'Monthly Shorts 15x ($849/mo)',
    basePrice: 849,
    billingSuffix: '/mo',
    unitLabel: '15 Shorts / mo',
    defaultFormat: '9:16',
    category: 'short',
    baseTurnaround: '48h priority queue',
  },
  'bundle-1': {
    id: 'bundle-1',
    tierId: 'bundle',
    name: 'Dual-Format Bundle (Single Pack)',
    shortLabel: 'Dual-Format Pack ($349)',
    basePrice: 349,
    billingSuffix: '/pack',
    unitLabel: 'single pack',
    defaultFormat: '16:9',
    category: 'longform',
    baseTurnaround: '3-4 day delivery',
  },
  'bundle-4': {
    id: 'bundle-4',
    tierId: 'bundle',
    name: 'Dual-Format Bundle (4 Packs / mo)',
    shortLabel: 'Dual-Format 4-Pack ($1,199/mo)',
    basePrice: 1199,
    billingSuffix: '/mo',
    unitLabel: '4 packs / mo',
    defaultFormat: '16:9',
    category: 'longform',
    baseTurnaround: '3-4 days per pack',
  },
};

export const PACKAGE_ORDER: PackageId[] = [
  'pilot',
  'monthly-8',
  'monthly-15',
  'bundle-1',
  'bundle-4',
];

export const ADDON_CATALOG: AddonOption[] = [
  {
    id: 'scriptwriting',
    label: 'Scriptwriting from raw idea',
    shortLabel: 'Scriptwriting',
    shortPrice: 25,
    longformPrice: 75,
    priceDisplay: '+$25 Short / +$75 Long-Form',
    detail: 'Send bullet points or a topic and get a paced narration script.',
  },
  {
    id: 'revision',
    label: 'Extra revision round',
    shortLabel: '2nd Revision',
    shortPrice: 20,
    longformPrice: 50,
    priceDisplay: '+$20 Short / +$50 Long-Form',
    detail: 'Adds one additional structured revision pass beyond the included round.',
  },
  {
    id: 'rush',
    label: 'Rush delivery (<24h)',
    shortLabel: 'Rush <24h',
    shortPrice: 30,
    longformPrice: null,
    priceDisplay: '+$30 Short',
    detail: 'Priority render queue for vertical 9:16 Shorts delivered within 24 hours.',
  },
];

export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

export function getAddonPriceForCategory(
  addon: AddonOption,
  category: PackageCategory
): number | null {
  return category === 'short' ? addon.shortPrice : addon.longformPrice;
}

export function calculateQuote(
  packageId: PackageId,
  requestedAddons: AddonId[]
): QuoteCalculation {
  const packageOption = PACKAGE_CATALOG[packageId] ?? PACKAGE_CATALOG.pilot;
  const uniqueAddons = Array.from(new Set(requestedAddons));
  const selectedAddons: QuoteLineItem[] = [];
  const ineligibleAddons: AddonId[] = [];

  for (const addon of ADDON_CATALOG) {
    if (!uniqueAddons.includes(addon.id)) continue;
    const price = getAddonPriceForCategory(addon, packageOption.category);
    if (price === null) {
      ineligibleAddons.push(addon.id);
    } else {
      selectedAddons.push({
        id: addon.id,
        label: addon.label,
        price,
      });
    }
  }

  const addonsTotal = selectedAddons.reduce((sum, item) => sum + item.price, 0);
  const totalPrice = packageOption.basePrice + addonsTotal;
  const suffix =
    packageOption.billingSuffix === 'one-time'
      ? ''
      : packageOption.billingSuffix;

  const hasRush = selectedAddons.some((item) => item.id === 'rush');
  const turnaroundLabel = hasRush
    ? '<24h Rush delivery'
    : packageOption.baseTurnaround;

  return {
    packageOption,
    basePrice: packageOption.basePrice,
    selectedAddons,
    ineligibleAddons,
    addonsTotal,
    totalPrice,
    formattedBasePrice: `${formatUsd(packageOption.basePrice)}${suffix}`,
    formattedTotal: `${formatUsd(totalPrice)}${suffix}`,
    turnaroundLabel,
  };
}

export function toggleAddonId(current: AddonId[], target: AddonId): AddonId[] {
  return current.includes(target)
    ? current.filter((id) => id !== target)
    : [...current, target];
}
