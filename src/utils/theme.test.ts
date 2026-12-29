import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isThemeMode,
  resolveInitialTheme,
  THEME_STORAGE_KEY,
  toggleThemeMode,
} from './theme';

test('THEME_STORAGE_KEY uses LG Consultoría namespace', () => {
  assert.equal(THEME_STORAGE_KEY, 'lg_theme_mode_v1');
});

test('isThemeMode validates only light or dark', () => {
  assert.equal(isThemeMode('light'), true);
  assert.equal(isThemeMode('dark'), true);
  assert.equal(isThemeMode('system'), false);
  assert.equal(isThemeMode(null), false);
  assert.equal(isThemeMode(undefined), false);
});

test('resolveInitialTheme prefers explicit saved value over system preference', () => {
  assert.equal(resolveInitialTheme('dark', false), 'dark');
  assert.equal(resolveInitialTheme('light', true), 'light');
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme(null, false), 'light');
  assert.equal(resolveInitialTheme('invalid', true), 'dark');
});

test('toggleThemeMode switches between light and dark', () => {
  assert.equal(toggleThemeMode('light'), 'dark');
  assert.equal(toggleThemeMode('dark'), 'light');
});
