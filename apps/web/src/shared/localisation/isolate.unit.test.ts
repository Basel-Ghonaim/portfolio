import { describe, expect, it } from 'vitest';

import { isolate } from './isolate.ts';

describe('isolate', () => {
  it('wraps the value in a first-strong isolate and its pop', () => {
    expect(isolate('README.md')).toBe('⁨README.md⁩');
  });
});
