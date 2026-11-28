// src/tests/components/SshKeyGeneratorConfig.spec.ts

import { webcrypto } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import SshKeyGeneratorConfig from '@/shared/components/forms/SshKeyGeneratorConfig.vue';

// jsdom's crypto has no SubtleCrypto; use Node's WebCrypto implementation.
vi.stubGlobal('crypto', webcrypto);

const mountConfig = () =>
  mount(SshKeyGeneratorConfig, {
    global: { mocks: { t: (key: string) => key } },
  });

async function waitForKey(wrapper: ReturnType<typeof mountConfig>) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(wrapper.find('[data-testid="ssh-public-key"]').exists()).toBe(true);
  });
}

const lastContent = (wrapper: ReturnType<typeof mountConfig>) =>
  (wrapper.emitted('update:content')?.at(-1)?.[0] as string) ?? '';

describe('SshKeyGeneratorConfig.vue', () => {
  beforeEach(() => localStorage.clear());

  it('generates an Ed25519 pair and emits the private key plus public key', async () => {
    const wrapper = mountConfig();
    await waitForKey(wrapper);

    const publicKey = wrapper.find('[data-testid="ssh-public-key"]').text();
    expect(publicKey).toMatch(/^ssh-ed25519 AAAA/);
    expect(wrapper.find('[data-testid="ssh-fingerprint"]').text()).toMatch(/^SHA256:/);

    const content = lastContent(wrapper);
    expect(content.startsWith('-----BEGIN OPENSSH PRIVATE KEY-----')).toBe(true);
    expect(content.trim().endsWith(publicKey)).toBe(true);
  });

  it('leaves the public key out of the secret when unchecked', async () => {
    const wrapper = mountConfig();
    await waitForKey(wrapper);

    await wrapper.find('[data-testid="ssh-include-public"]').setValue(false);
    const content = lastContent(wrapper);
    expect(content).toContain('-----END OPENSSH PRIVATE KEY-----');
    expect(content).not.toContain('ssh-ed25519 ');
  });

  it('puts the comment on the public key and remembers it', async () => {
    const first = mountConfig();
    await waitForKey(first);
    await first.find('[data-testid="ssh-comment-input"]').setValue('deploy@web01');
    expect(first.find('[data-testid="ssh-public-key"]').text()).toMatch(/ deploy@web01$/);
    first.unmount();

    const second = mountConfig();
    await waitForKey(second);
    expect(
      (second.find('[data-testid="ssh-comment-input"]').element as HTMLInputElement).value
    ).toBe('deploy@web01');
  });

  it('creates a new pair when regenerated', async () => {
    const wrapper = mountConfig();
    await waitForKey(wrapper);
    const before = wrapper.find('[data-testid="ssh-fingerprint"]').text();

    await wrapper.find('[data-testid="ssh-regenerate-button"]').trigger('click');
    await waitForKey(wrapper);
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="ssh-fingerprint"]').text()).not.toBe(before)
    );
  });
});
