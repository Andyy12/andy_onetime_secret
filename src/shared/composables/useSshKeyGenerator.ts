// src/shared/composables/useSshKeyGenerator.ts

import { computed, ref, shallowRef, watch } from 'vue';

/**
 * In-browser SSH key pair generator.
 *
 * Keys are created with WebCrypto and encoded in OpenSSH's own formats:
 * the one-line public key (`ssh-ed25519 AAAA… comment`) and an unencrypted
 * `-----BEGIN OPENSSH PRIVATE KEY-----` block (PROTOCOL.key, cipher/kdf
 * "none"). The private key never leaves the browser except as the content
 * of the secret the viewer chooses to create.
 */

export type SshKeyType = 'ed25519' | 'rsa-4096' | 'rsa-3072';

export const SSH_KEY_TYPES: readonly SshKeyType[] = ['ed25519', 'rsa-4096', 'rsa-3072'];

/** Longest comment accepted; OpenSSH has no limit, this keeps the UI sane. */
export const SSH_COMMENT_MAX_LENGTH = 100;

/** Raw key material; encoding with a comment happens separately. */
export interface SshKeyMaterial {
  type: SshKeyType;
  /** SSH wire-format public key blob. */
  publicBlob: Uint8Array;
  /** Key-specific private fields, already SSH-encoded (after the key type). */
  privateFields: Uint8Array;
  /** `SHA256:…` fingerprint, as `ssh-keygen -l` prints it. */
  fingerprint: string;
}

export interface SshKeyPair {
  type: SshKeyType;
  publicKey: string;
  privateKey: string;
  fingerprint: string;
}

// ---------------------------------------------------------------------------
// SSH wire-format helpers (RFC 4251 §5)
// ---------------------------------------------------------------------------

const textEncoder = new TextEncoder();

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function sshUint32(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0);
  return out;
}

function sshString(data: Uint8Array | string): Uint8Array {
  const bytes = typeof data === 'string' ? textEncoder.encode(data) : data;
  return concatBytes([sshUint32(bytes.length), bytes]);
}

/** Unsigned big-endian integer → SSH mpint (minimal, sign-safe). */
function sshMpint(unsigned: Uint8Array): Uint8Array {
  let start = 0;
  while (start < unsigned.length && unsigned[start] === 0) start++;
  let bytes = unsigned.subarray(start);
  if (bytes.length > 0 && bytes[0] & 0x80) {
    bytes = concatBytes([new Uint8Array([0]), bytes]);
  }
  return sshString(bytes);
}

function base64FromBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function bytesFromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function keyTypeName(type: SshKeyType): 'ssh-ed25519' | 'ssh-rsa' {
  return type === 'ed25519' ? 'ssh-ed25519' : 'ssh-rsa';
}

// ---------------------------------------------------------------------------
// Key generation
// ---------------------------------------------------------------------------

/** Strips line breaks and control characters; trims and caps the length. */
export function sanitizeSshComment(comment: string): string {
  return comment
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .trim()
    .slice(0, SSH_COMMENT_MAX_LENGTH);
}

let ed25519SupportCache: Promise<boolean> | null = null;

/** Whether this browser's WebCrypto can create Ed25519 keys. */
export function isEd25519Supported(): Promise<boolean> {
  if (!ed25519SupportCache) {
    ed25519SupportCache = (async () => {
      try {
        await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
        return true;
      } catch {
        return false;
      }
    })();
  }
  return ed25519SupportCache;
}

async function fingerprintOf(publicBlob: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', publicBlob as BufferSource));
  return `SHA256:${base64FromBytes(digest).replace(/=+$/, '')}`;
}

async function createEd25519Material(): Promise<SshKeyMaterial> {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, [
    'sign',
    'verify',
  ])) as CryptoKeyPair;
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const seed = bytesFromBase64Url(jwk.d!);
  const pub = bytesFromBase64Url(jwk.x!);

  const publicBlob = concatBytes([sshString('ssh-ed25519'), sshString(pub)]);
  // OpenSSH stores the 64-byte "secret key": seed followed by the public key.
  const privateFields = concatBytes([sshString(pub), sshString(concatBytes([seed, pub]))]);

  return { type: 'ed25519', publicBlob, privateFields, fingerprint: await fingerprintOf(publicBlob) };
}

async function createRsaMaterial(type: 'rsa-4096' | 'rsa-3072'): Promise<SshKeyMaterial> {
  const pair = (await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: type === 'rsa-4096' ? 4096 : 3072,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  )) as CryptoKeyPair;
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const [n, e, d, p, q, iqmp] = [jwk.n, jwk.e, jwk.d, jwk.p, jwk.q, jwk.qi].map((part) =>
    bytesFromBase64Url(part!)
  );

  const publicBlob = concatBytes([sshString('ssh-rsa'), sshMpint(e), sshMpint(n)]);
  const privateFields = concatBytes([
    sshMpint(n),
    sshMpint(e),
    sshMpint(d),
    sshMpint(iqmp),
    sshMpint(p),
    sshMpint(q),
  ]);

  return { type, publicBlob, privateFields, fingerprint: await fingerprintOf(publicBlob) };
}

/** Creates fresh key material of the given type. */
export function createSshKeyMaterial(type: SshKeyType): Promise<SshKeyMaterial> {
  return type === 'ed25519' ? createEd25519Material() : createRsaMaterial(type);
}

/** Encodes key material as OpenSSH public and private keys with a comment. */
export function encodeSshKeyPair(material: SshKeyMaterial, rawComment: string): SshKeyPair {
  const comment = sanitizeSshComment(rawComment);
  const typeName = keyTypeName(material.type);

  const publicKey = [typeName, base64FromBytes(material.publicBlob), comment]
    .filter(Boolean)
    .join(' ');

  // Private section: two matching check ints, the key, the comment, then
  // padding 1, 2, 3… up to the 8-byte block size of the "none" cipher.
  const checkInt = crypto.getRandomValues(new Uint32Array(1))[0];
  const unpadded = concatBytes([
    sshUint32(checkInt),
    sshUint32(checkInt),
    sshString(typeName),
    material.privateFields,
    sshString(comment),
  ]);
  const padLength = (8 - (unpadded.length % 8)) % 8;
  const padding = Uint8Array.from({ length: padLength }, (_, i) => i + 1);
  const privateSection = concatBytes([unpadded, padding]);

  const body = concatBytes([
    textEncoder.encode('openssh-key-v1\0'),
    sshString('none'), // cipher
    sshString('none'), // kdf
    sshString(''), // kdf options
    sshUint32(1), // number of keys
    sshString(material.publicBlob),
    sshString(privateSection),
  ]);

  const lines = base64FromBytes(body).match(/.{1,70}/g) ?? [];
  const privateKey = [
    '-----BEGIN OPENSSH PRIVATE KEY-----',
    ...lines,
    '-----END OPENSSH PRIVATE KEY-----',
    '',
  ].join('\n');

  return { type: material.type, publicKey, privateKey, fingerprint: material.fingerprint };
}

/** The text that goes into the secret. */
export function buildSshSecret(pair: SshKeyPair, includePublicKey: boolean): string {
  return includePublicKey ? `${pair.privateKey}\n${pair.publicKey}\n` : pair.privateKey;
}

// ---------------------------------------------------------------------------
// Per-browser preferences (never the key itself)
// ---------------------------------------------------------------------------

export const SSH_GENERATOR_PREFS_STORAGE_KEY = 'godatalize.sshKeyGenerator.v1';

export interface SshKeyGeneratorPrefs {
  keyType: SshKeyType;
  comment: string;
  includePublicKey: boolean;
}

/** Reads saved settings, or null when missing, invalid, or storage is blocked. */
export function loadSshGeneratorPrefs(): SshKeyGeneratorPrefs | null {
  try {
    const raw = localStorage.getItem(SSH_GENERATOR_PREFS_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!SSH_KEY_TYPES.includes(data.keyType as SshKeyType)) return null;
    if (typeof data.comment !== 'string' || typeof data.includePublicKey !== 'boolean') return null;
    return {
      keyType: data.keyType as SshKeyType,
      comment: sanitizeSshComment(data.comment),
      includePublicKey: data.includePublicKey,
    };
  } catch {
    return null;
  }
}

/** Saves settings; silently skipped when storage is unavailable. */
export function saveSshGeneratorPrefs(prefs: SshKeyGeneratorPrefs): void {
  try {
    localStorage.setItem(
      SSH_GENERATOR_PREFS_STORAGE_KEY,
      JSON.stringify({ ...prefs, comment: sanitizeSshComment(prefs.comment) })
    );
  } catch {
    /* storage blocked (private mode, quota) — the preference is a convenience */
  }
}

// ---------------------------------------------------------------------------
// Composable
// ---------------------------------------------------------------------------

export function useSshKeyGenerator(initial: Partial<SshKeyGeneratorPrefs> = {}) {
  const keyType = ref<SshKeyType>(initial.keyType ?? 'ed25519');
  const comment = ref(initial.comment ?? '');
  const includePublicKey = ref(initial.includePublicKey ?? true);

  const ed25519Supported = ref(true);
  const isGenerating = ref(false);
  const hasError = ref(false);
  const material = shallowRef<SshKeyMaterial | null>(null);

  // Only the newest request may land; RSA 4096 can take a second or more,
  // and the viewer may switch types meanwhile.
  let generation = 0;

  async function generate(): Promise<void> {
    const current = ++generation;
    isGenerating.value = true;
    hasError.value = false;
    try {
      if (keyType.value === 'ed25519' && !(await isEd25519Supported())) {
        ed25519Supported.value = false;
        keyType.value = 'rsa-4096'; // the watcher starts a new generation
        return;
      }
      const created = await createSshKeyMaterial(keyType.value);
      if (current === generation) material.value = created;
    } catch {
      if (current === generation) {
        material.value = null;
        hasError.value = true;
      }
    } finally {
      if (current === generation) isGenerating.value = false;
    }
  }

  // Re-encode (not regenerate) when only the comment changes.
  const keyPair = computed<SshKeyPair | null>(() =>
    material.value ? encodeSshKeyPair(material.value, comment.value) : null
  );

  const secretContent = computed(() =>
    keyPair.value ? buildSshSecret(keyPair.value, includePublicKey.value) : ''
  );

  watch(keyType, () => void generate());

  void isEd25519Supported().then((supported) => {
    ed25519Supported.value = supported;
  });
  void generate();

  return {
    keyType,
    comment,
    includePublicKey,
    ed25519Supported,
    isGenerating,
    hasError,
    keyPair,
    secretContent,
    generate,
  };
}
