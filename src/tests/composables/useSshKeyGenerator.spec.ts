// src/tests/composables/useSshKeyGenerator.spec.ts

import { webcrypto } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SSH_GENERATOR_PREFS_STORAGE_KEY,
  buildSshSecret,
  createSshKeyMaterial,
  encodeSshKeyPair,
  loadSshGeneratorPrefs,
  sanitizeSshComment,
  saveSshGeneratorPrefs,
  useSshKeyGenerator,
} from '@/shared/composables/useSshKeyGenerator';

// jsdom's crypto has no SubtleCrypto; use Node's WebCrypto implementation.
vi.stubGlobal('crypto', webcrypto);

/** Minimal reader for the SSH wire format, used to parse keys back. */
class SshReader {
  private offset = 0;
  constructor(private readonly bytes: Uint8Array) {}
  get remaining() {
    return this.bytes.length - this.offset;
  }
  uint32(): number {
    const value = new DataView(this.bytes.buffer, this.bytes.byteOffset).getUint32(this.offset);
    this.offset += 4;
    return value;
  }
  raw(length: number): Uint8Array {
    const out = this.bytes.slice(this.offset, this.offset + length);
    this.offset += length;
    return out;
  }
  string(): Uint8Array {
    return this.raw(this.uint32());
  }
  text(): string {
    return new TextDecoder().decode(this.string());
  }
}

function decodePem(privateKey: string): Uint8Array {
  const body = privateKey
    .replace('-----BEGIN OPENSSH PRIVATE KEY-----', '')
    .replace('-----END OPENSSH PRIVATE KEY-----', '')
    .replace(/\s+/g, '');
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}

function parsePrivateKey(privateKey: string) {
  const bytes = decodePem(privateKey);
  const magic = new TextDecoder().decode(bytes.slice(0, 15));
  const reader = new SshReader(bytes.slice(15));
  const header = {
    magic,
    cipher: reader.text(),
    kdf: reader.text(),
    kdfOptions: reader.string(),
    keyCount: reader.uint32(),
    publicBlob: reader.string(),
  };
  const section = reader.string();
  return { header, section, trailing: reader.remaining };
}

describe('sanitizeSshComment', () => {
  it('turns line breaks into spaces, trims and caps the length', () => {
    expect(sanitizeSshComment('  andy@server\nevil  ')).toBe('andy@server evil');
    expect(sanitizeSshComment('x'.repeat(500))).toHaveLength(100);
  });
});

describe.each(['ed25519', 'rsa-3072'] as const)('%s key pair', (type) => {
  it('encodes a public key and an OpenSSH private key that agree', async () => {
    const material = await createSshKeyMaterial(type);
    const pair = encodeSshKeyPair(material, 'andy@server');
    const typeName = type === 'ed25519' ? 'ssh-ed25519' : 'ssh-rsa';

    const [pubType, pubBase64, pubComment] = pair.publicKey.split(' ');
    expect(pubType).toBe(typeName);
    expect(pubComment).toBe('andy@server');
    expect(pair.fingerprint).toMatch(/^SHA256:[A-Za-z0-9+/]{43}$/);

    const { header, section, trailing } = parsePrivateKey(pair.privateKey);
    expect(header.magic).toBe('openssh-key-v1\0');
    expect(header.cipher).toBe('none');
    expect(header.kdf).toBe('none');
    expect(header.kdfOptions).toHaveLength(0);
    expect(header.keyCount).toBe(1);
    expect(btoa(String.fromCharCode(...header.publicBlob))).toBe(pubBase64);
    expect(trailing).toBe(0);

    // Private section: matching check ints, key type, then padded to 8 bytes.
    expect(section.length % 8).toBe(0);
    const priv = new SshReader(section);
    expect(priv.uint32()).toBe(priv.uint32());
    expect(priv.text()).toBe(typeName);

    if (type === 'ed25519') {
      const pub = priv.string();
      const secret = priv.string();
      expect(pub).toHaveLength(32);
      expect(secret).toHaveLength(64);
      expect(secret.slice(32)).toEqual(pub);
    } else {
      for (let i = 0; i < 6; i++) priv.string(); // n, e, d, iqmp, p, q
    }
    expect(priv.text()).toBe('andy@server');
    const padding = priv.raw(priv.remaining);
    expect(Array.from(padding)).toEqual(Array.from(padding, (_, i) => i + 1));
  });
});

describe('buildSshSecret', () => {
  const pair = {
    type: 'ed25519' as const,
    publicKey: 'ssh-ed25519 AAAA test',
    privateKey: '-----BEGIN OPENSSH PRIVATE KEY-----\nabc\n-----END OPENSSH PRIVATE KEY-----\n',
    fingerprint: 'SHA256:x',
  };

  it('adds the public key after a blank line when asked', () => {
    expect(buildSshSecret(pair, true)).toBe(`${pair.privateKey}\nssh-ed25519 AAAA test\n`);
  });

  it('holds only the private key otherwise', () => {
    expect(buildSshSecret(pair, false)).toBe(pair.privateKey);
  });
});

describe('SSH generator preferences', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips saved settings', () => {
    const prefs = { keyType: 'rsa-4096' as const, comment: 'ops@db', includePublicKey: false };
    saveSshGeneratorPrefs(prefs);
    expect(loadSshGeneratorPrefs()).toEqual(prefs);
  });

  it('rejects unknown key types and malformed data', () => {
    localStorage.setItem(
      SSH_GENERATOR_PREFS_STORAGE_KEY,
      JSON.stringify({ keyType: 'dsa', comment: '', includePublicKey: true })
    );
    expect(loadSshGeneratorPrefs()).toBeNull();
    localStorage.setItem(SSH_GENERATOR_PREFS_STORAGE_KEY, '{not json');
    expect(loadSshGeneratorPrefs()).toBeNull();
  });
});

describe('useSshKeyGenerator', () => {
  it('generates a key pair and re-encodes it when the comment changes', async () => {
    const generator = useSshKeyGenerator({ comment: 'first' });
    await vi.waitFor(() => expect(generator.keyPair.value).not.toBeNull());

    const fingerprint = generator.keyPair.value!.fingerprint;
    expect(generator.keyPair.value!.publicKey.endsWith(' first')).toBe(true);
    expect(generator.secretContent.value).toContain('BEGIN OPENSSH PRIVATE KEY');

    generator.comment.value = 'second';
    expect(generator.keyPair.value!.publicKey.endsWith(' second')).toBe(true);
    expect(generator.keyPair.value!.fingerprint).toBe(fingerprint); // same key
  });
});
