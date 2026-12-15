import assert from 'node:assert/strict';
import test from 'node:test';
import { isConfiguredSupabase } from './supabase.js';

test('placeholder supabase settings are not treated as a real project', () => {
  assert.equal(isConfiguredSupabase('YOUR_SUPABASE_URL', 'YOUR_SUPABASE_ANON_KEY'), false);
  assert.equal(isConfiguredSupabase('', 'key'), false);
  assert.equal(isConfiguredSupabase('https://example.supabase.co', ''), false);
  assert.equal(isConfiguredSupabase(undefined, undefined), false);
});

test('a real https project url and key are accepted', () => {
  assert.equal(isConfiguredSupabase('https://example.supabase.co', 'public-anon-key'), true);
  assert.equal(isConfiguredSupabase('http://127.0.0.1:54321', 'local-key'), true);
});
