import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditCopyDiscipline,
  formatPilotIntakeMessage,
  validatePilotIntake,
} from './intake';
import {
  CLIMAX_CTA_CONTENT,
  FAQ_ITEMS,
  HERO_CONTENT,
  PRICING_CONTENT,
  PROCESS_CONTENT,
  REVIEWS_CONTENT,
  SAMPLES_CONTENT,
} from '../data/studioContent';

test('validatePilotIntake rejects empty or overly short script/topic', () => {
  const emptyResult = validatePilotIntake({
    packageName: 'Pilot 3D Short ($69)',
    scriptOrTopic: '   ',
    format: '9:16',
    voicePreference: 'elevenlabs',
    brandColor: 'Amber Gold',
  });
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.scriptOrTopic);

  const shortResult = validatePilotIntake({
    packageName: 'Pilot 3D Short ($69)',
    scriptOrTopic: 'Short',
    format: '9:16',
    voicePreference: 'elevenlabs',
    brandColor: '',
  });
  assert.equal(shortResult.valid, false);
  assert.ok(shortResult.errors.scriptOrTopic);
});

test('validatePilotIntake accepts valid 4-field submission', () => {
  const result = validatePilotIntake({
    packageName: 'Pilot 3D Short ($69)',
    scriptOrTopic: 'Why airplane windows have a tiny breather hole at 35,000 feet',
    format: '9:16',
    voicePreference: 'own-mp3',
    brandColor: 'Warm Amber',
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('formatPilotIntakeMessage outputs structured Reddit/Email brief without forbidden punctuation', () => {
  const message = formatPilotIntakeMessage({
    packageName: 'Dual-Format Bundle ($349/pack)',
    scriptOrTopic: 'How 1990s Honda engines reached 300,000 miles without major rebuilds',
    format: '16:9',
    voicePreference: 'own-mp3',
    brandColor: 'Crisp White + Black',
  });

  assert.match(message, /Dual-Format Bundle \(\$349\/pack\)/);
  assert.match(message, /1\. Script or Topic: How 1990s Honda engines/);
  assert.match(message, /2\. Format: 16:9 Horizontal Long-Form/);
  assert.match(message, /3\. Voice Preference: I will provide my own MP3 voiceover/);
  assert.match(message, /4\. Brand \/ Caption Color: Crisp White \+ Black/);
  assert.deepEqual(auditCopyDiscipline(message), []);
});

test('all studio landing page copy passes zero em-dash, zero double-hyphen, and zero buzzword rules', () => {
  const serializedCopy = JSON.stringify({
    HERO_CONTENT,
    SAMPLES_CONTENT,
    PRICING_CONTENT,
    PROCESS_CONTENT,
    REVIEWS_CONTENT,
    FAQ_ITEMS,
    CLIMAX_CTA_CONTENT,
  });

  assert.deepEqual(auditCopyDiscipline(serializedCopy), []);
});
