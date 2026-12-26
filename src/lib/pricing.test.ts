import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADDON_CATALOG,
  PACKAGE_CATALOG,
  calculateQuote,
  toggleAddonId,
} from './pricing';
import { auditCopyDiscipline, formatPilotIntakeMessage } from './intake';

test('calculateQuote sums Pilot Short base price and Short add-on rates accurately', () => {
  const quote = calculateQuote('pilot', ['scriptwriting', 'revision', 'rush']);
  assert.equal(quote.basePrice, 69);
  assert.equal(quote.addonsTotal, 75);
  assert.equal(quote.totalPrice, 144);
  assert.equal(quote.formattedTotal, '$144');
  assert.equal(quote.turnaroundLabel, '<24h Rush delivery');
  assert.deepEqual(quote.ineligibleAddons, []);
});

test('calculateQuote uses Long-Form add-on rates and excludes Short-only Rush on Dual-Format packs', () => {
  const quote = calculateQuote('bundle-1', ['scriptwriting', 'revision', 'rush']);
  assert.equal(quote.basePrice, 349);
  assert.equal(quote.addonsTotal, 125);
  assert.equal(quote.totalPrice, 474);
  assert.equal(quote.formattedTotal, '$474/pack');
  assert.deepEqual(quote.ineligibleAddons, ['rush']);
  assert.equal(quote.turnaroundLabel, '3-4 day delivery');
});

test('calculateQuote formats monthly packages with /mo suffix and comma thousands', () => {
  const quote = calculateQuote('bundle-4', ['scriptwriting']);
  assert.equal(quote.totalPrice, 1274);
  assert.equal(quote.formattedTotal, '$1,274/mo');

  const growthShorts = calculateQuote('monthly-15', []);
  assert.equal(growthShorts.formattedTotal, '$849/mo');
  assert.equal(growthShorts.turnaroundLabel, '48h priority queue');
});

test('toggleAddonId adds and removes add-ons without mutating input', () => {
  const initial = ['scriptwriting'] as const;
  const added = toggleAddonId([...initial], 'rush');
  assert.deepEqual(added, ['scriptwriting', 'rush']);

  const removed = toggleAddonId(added, 'scriptwriting');
  assert.deepEqual(removed, ['rush']);
});

test('formatted intake brief includes itemized add-ons and passes copy discipline audit', () => {
  const quote = calculateQuote('pilot', ['scriptwriting', 'rush']);
  const message = formatPilotIntakeMessage({
    packageName: quote.packageOption.name,
    scriptOrTopic: 'Why commercial jets paint spiral swirls on engine spinners',
    format: '9:16',
    voicePreference: 'elevenlabs',
    brandColor: 'Amber Gold (#F59E0B)',
    addons: quote.selectedAddons,
    estimatedTotal: quote.formattedTotal,
    turnaroundLabel: quote.turnaroundLabel,
  });

  assert.match(message, /5\. Add-Ons: Scriptwriting from raw idea \(\+\$25\), Rush delivery \(<24h\) \(\+\$30\)/);
  assert.match(message, /Estimated Quote: \$124 \| Target: <24h Rush delivery/);
  assert.deepEqual(auditCopyDiscipline(message), []);
  assert.deepEqual(auditCopyDiscipline(JSON.stringify({ PACKAGE_CATALOG, ADDON_CATALOG })), []);
});
