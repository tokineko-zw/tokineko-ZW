import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemberAuthModal } from '../src/components/MemberAuthModal';

test('member modal offers configured methods in all three languages and keeps password login available', () => {
  const unused = async (): Promise<never> => { throw new Error('unexpected request'); };
  for (const lang of ['zh-TW', 'zh-CN', 'ja-JP'] as const) {
    const render = (initialMode: 'login' | 'register', enabled: boolean) =>
      renderToStaticMarkup(createElement(MemberAuthModal, {
        lang, open: true, initialMode, onRegister: unused, onLogin: unused, onClose: () => {},
        providers: { email: true, google: enabled, emailRegistration: enabled, line: false,
          threshold: 2, maxRewards: 3, rebateRatePct: 20, chartHistoryDays: 7 },
      }));
    const signup = render('register', true);
    assert.match(signup, /one-time-code/);
    assert.match(signup, /Google/);
    assert.doesNotMatch(render('register', false), /one-time-code|Google|new-password/);
    assert.match(render('login', false), /current-password/);
    assert.doesNotMatch(render('login', true), /one-time-code/);
  }
});
