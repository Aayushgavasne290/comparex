import {
  AVATAR_ACCESSORY_IDS,
  DEFAULT_AVATAR_CONFIG,
  sanitizeAvatarConfig,
  validateDisplayName,
} from './identity.types';

describe('identity validation and sanitization', () => {
  it('accepts clean display names between 3 and 24 chars', () => {
    expect(validateDisplayName('  Smart Saver Aarav  ')).toEqual({
      valid: true,
      normalized: 'Smart Saver Aarav',
    });
  });

  it('rejects too-short, too-long, or invalid symbol display names', () => {
    expect(validateDisplayName('ab').valid).toBe(false);
    expect(validateDisplayName('A'.repeat(25)).valid).toBe(false);
    expect(validateDisplayName('_bad_').valid).toBe(false);
  });

  it('blocks reserved and offensive display names including leetspeak variants', () => {
    expect(validateDisplayName('admin').valid).toBe(false);
    expect(validateDisplayName('sh1t happens').valid).toBe(false);
    expect(validateDisplayName('Smart Fuck User').valid).toBe(false);
  });

  it('sanitizes invalid avatar config fields back to safe allowlisted defaults', () => {
    const clean = sanitizeAvatarConfig({
      character: 'SPIDERMAN' as never,
      bgColor: 'javascript:alert(1)',
      accessory: 'CAP',
      expression: 'COOL',
    });

    expect(clean.character).toBe(DEFAULT_AVATAR_CONFIG.character);
    expect(clean.bgColor).toBe(DEFAULT_AVATAR_CONFIG.bgColor);
    expect(AVATAR_ACCESSORY_IDS).toContain(clean.accessory);
    expect(clean.accessory).toBe('CAP');
    expect(clean.expression).toBe('COOL');
  });
});
