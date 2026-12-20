import { describe, expect, test, vi } from 'vitest';

import {
  consumeAuthRedirectPending,
  markAuthRedirectPending,
} from 'utils/authRedirectPending';

function stubBrowser(storage: Partial<Storage>) {
  vi.stubGlobal('window', {});
  vi.stubGlobal('sessionStorage', storage);
}

describe('pending sign-in redirect', () => {
  test('is reported once after being marked', () => {
    const stored = new Map<string, string>();
    stubBrowser({
      getItem: (key) => stored.get(key) ?? null,
      removeItem: (key) => void stored.delete(key),
      setItem: (key, value) => void stored.set(key, value),
    });

    expect(consumeAuthRedirectPending()).toBe(false);
    markAuthRedirectPending();
    expect(consumeAuthRedirectPending()).toBe(true);
    expect(consumeAuthRedirectPending()).toBe(false);
  });

  test('is false when storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    stubBrowser({ getItem: blocked, setItem: blocked });

    expect(() => markAuthRedirectPending()).not.toThrow();
    expect(consumeAuthRedirectPending()).toBe(false);
  });

  test('does nothing on the server', () => {
    expect(() => markAuthRedirectPending()).not.toThrow();
    expect(consumeAuthRedirectPending()).toBe(false);
  });
});
