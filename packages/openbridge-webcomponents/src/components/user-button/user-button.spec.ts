import {describe, it, expect} from 'vitest';
import {initialsFromName, Variant, type ObcUserButton} from './user-button.js';

describe('initialsFromName', () => {
  it('takes the first letter of the first and last word', () => {
    expect(initialsFromName('Ola Nordmann')).toBe('ON');
    expect(initialsFromName('Kari Anne Nordmann')).toBe('KN');
  });

  it('returns one letter for a single word', () => {
    expect(initialsFromName('Ola')).toBe('O');
    expect(initialsFromName('O')).toBe('O');
  });

  it('returns an empty string for an empty or blank name', () => {
    expect(initialsFromName('')).toBe('');
    expect(initialsFromName('   ')).toBe('');
  });

  it('ignores surrounding and repeated whitespace', () => {
    expect(initialsFromName('  Ola   Nordmann  ')).toBe('ON');
  });

  it('keeps the original case', () => {
    expect(initialsFromName('ola nordmann')).toBe('on');
  });
});

describe('obc-user-button initials variant', () => {
  async function mount(initials: string) {
    const el = document.createElement('obc-user-button') as ObcUserButton;
    el.variant = Variant.initials;
    el.initials = initials;
    document.body.appendChild(el);
    await el.updateComplete;
    return el;
  }

  it('shows the initials when there are any', async () => {
    const el = await mount('JD');
    expect(
      el.shadowRoot!.querySelector('.user-initials')?.textContent
    ).toContain('JD');
    expect(el.shadowRoot!.querySelector('.icon-container')).toBeNull();
    el.remove();
  });

  it('falls back to the icon when the initials are empty or blank', async () => {
    for (const initials of ['', '   ']) {
      const el = await mount(initials);
      expect(el.shadowRoot!.querySelector('.icon-container')).not.toBeNull();
      expect(el.shadowRoot!.querySelector('.user-initials')).toBeNull();
      el.remove();
    }
  });

  it('does not name the button with blank initials', async () => {
    const el = await mount('   ');
    expect(
      el.shadowRoot!.querySelector('[aria-label]')?.getAttribute('aria-label')
    ).toBe('User button');
    el.remove();
  });
});
