/**
 * Nostr Blockcrypt Library
 * 
 * Implements NIP-BC: Plausibly Deniable Encrypted Messages
 * 
 * Combines NIP-44 compatibility with blockcrypt-style multi-slot encryption
 * for plausible deniability. Each message can contain multiple encrypted slots:
 * - Slot 1: NIP-44 conversation key → decoy message
 * - Slot 2+: Custom passwords → hidden messages
 * 
 * Headers are indistinguishable - cannot tell how many slots exist.
 */

import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import { hkdf } from '@noble/hashes/hkdf';
import { sha256 } from '@noble/hashes/sha256';
import { randomBytes } from '@noble/hashes/utils';
import * as secp from '@noble/secp256k1';

// === CONSTANTS ===

const HEADER_SIZE = 32; // bytes per header slot (offset + length + nonce)
const MAX_SLOTS = 4;
const HEADERS_LENGTH = HEADER_SIZE * MAX_SLOTS; // 128 bytes total
const NONCE_SIZE = 24; // XChaCha20 nonce size
const AUTH_TAG_SIZE = 16; // Poly1305 auth tag size

// === TYPES ===

export interface Secret {
  message: string;
  key: Uint8Array | string; // Uint8Array for NIP-44 key, string for password
}

export interface EncryptedBlock {
  salt: string; // base64
  iv: string; // base64
  headers: string; // base64 (padded, indistinguishable)
  data: string; // base64 (padded)
}

// === KEY DERIVATION ===

/**
 * Derive an encryption key from input key material using HKDF
 */
function deriveKey(
  input: Uint8Array | string,
  salt: Uint8Array,
  info: string
): Uint8Array {
  const inputBytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input;
  return hkdf(sha256, inputBytes, salt, new TextEncoder().encode(info), 32);
}

/**
 * Get NIP-44 conversation key between two parties
 * This is compatible with standard NIP-44 encryption
 */
export function getConversationKey(
  privateKey: Uint8Array,
  publicKey: Uint8Array
): Uint8Array {
  // Get shared secret point via ECDH
  const sharedPoint = secp.getSharedSecret(privateKey, publicKey);
  // Use only X coordinate (first 33 bytes minus the prefix byte)
  const sharedX = sharedPoint.slice(1, 33);
  // Derive conversation key with NIP-44 salt
  return hkdf(sha256, sharedX, new TextEncoder().encode('nip44-v2'), new Uint8Array(), 32);
}

// === ENCRYPTION ===

/**
 * Encrypt multiple secrets into a single blockcrypt-style payload
 * 
 * Each secret can use a different key (NIP-44 conversation key or password).
 * Headers are encrypted and padded to make them indistinguishable.
 * Cannot determine how many secrets exist by examining the ciphertext.
 */
export function encrypt(secrets: Secret[]): EncryptedBlock {
  if (secrets.length === 0 || secrets.length > MAX_SLOTS) {
    throw new Error(`Must have 1-${MAX_SLOTS} secrets`);
  }

  const salt = randomBytes(16);
  const iv = randomBytes(NONCE_SIZE);

  const headers: Uint8Array[] = [];
  const dataChunks: Uint8Array[] = [];
  let dataOffset = 0;

  // Encrypt each secret
  for (const secret of secrets) {
    // Derive encryption keys
    const dataKey = deriveKey(secret.key, salt, 'nostr-blockcrypt');
    const headerKey = deriveKey(secret.key, salt, 'nostr-blockcrypt-header');

    // Encrypt message data
    const nonce = randomBytes(NONCE_SIZE);
    const cipher = xchacha20poly1305(dataKey, nonce);
    const messageBytes = new TextEncoder().encode(secret.message);
    const encrypted = cipher.encrypt(messageBytes);

    // Create header: offset (4 bytes) + length (4 bytes) + nonce (24 bytes) = 32 bytes
    const header = new Uint8Array(HEADER_SIZE);
    const view = new DataView(header.buffer);
    view.setUint32(0, dataOffset, true); // little-endian offset
    view.setUint32(4, encrypted.length, true); // little-endian length
    header.set(nonce, 8); // nonce at bytes 8-31

    // Encrypt header
    const headerCipher = xchacha20poly1305(headerKey, iv);
    const encryptedHeader = headerCipher.encrypt(header);

    headers.push(encryptedHeader);
    dataChunks.push(encrypted);
    dataOffset += encrypted.length;
  }

  // Pad headers to fixed length (indistinguishable from random)
  const totalHeadersSize = headers.reduce((sum, h) => sum + h.length, 0);
  const paddedHeadersLength = HEADERS_LENGTH + MAX_SLOTS * AUTH_TAG_SIZE;
  const headersBuffer = new Uint8Array(paddedHeadersLength);

  let headerOffset = 0;
  for (const h of headers) {
    headersBuffer.set(h, headerOffset);
    headerOffset += h.length;
  }

  // Fill remaining with random bytes (looks like more encrypted headers)
  const remainingHeaders = randomBytes(paddedHeadersLength - headerOffset);
  headersBuffer.set(remainingHeaders, headerOffset);

  // Combine and pad data
  const totalDataLength = dataChunks.reduce((sum, d) => sum + d.length, 0);
  // Pad to 64-byte boundary + extra random padding
  const paddedDataLength = Math.ceil(totalDataLength / 64) * 64 + 64;
  const dataBuffer = new Uint8Array(paddedDataLength);

  let dataPos = 0;
  for (const chunk of dataChunks) {
    dataBuffer.set(chunk, dataPos);
    dataPos += chunk.length;
  }

  // Fill rest with random bytes
  const remainingData = randomBytes(paddedDataLength - dataPos);
  dataBuffer.set(remainingData, dataPos);

  // Return base64-encoded payload
  return {
    salt: Buffer.from(salt).toString('base64'),
    iv: Buffer.from(iv).toString('base64'),
    headers: Buffer.from(headersBuffer).toString('base64'),
    data: Buffer.from(dataBuffer).toString('base64'),
  };
}

// === DECRYPTION ===

/**
 * Decrypt a blockcrypt payload with a specific key
 * 
 * Returns the decrypted message if the key is valid for any slot,
 * or null if the key doesn't match any slot.
 * 
 * Cannot determine how many total slots exist - just tries to decrypt
 * until a valid header/message pair is found.
 */
export function decrypt(
  block: EncryptedBlock,
  key: Uint8Array | string
): string | null {
  // Decode base64
  const salt = new Uint8Array(Buffer.from(block.salt, 'base64'));
  const iv = new Uint8Array(Buffer.from(block.iv, 'base64'));
  const headers = new Uint8Array(Buffer.from(block.headers, 'base64'));
  const data = new Uint8Array(Buffer.from(block.data, 'base64'));

  // Derive keys for this secret
  const headerKey = deriveKey(key, salt, 'nostr-blockcrypt-header');
  const dataKey = deriveKey(key, salt, 'nostr-blockcrypt');

  // Try to decrypt each potential header slot
  const encryptedHeaderSize = HEADER_SIZE + AUTH_TAG_SIZE; // 32 + 16 = 48 bytes

  for (
    let i = 0;
    i <= headers.length - encryptedHeaderSize;
    i += encryptedHeaderSize
  ) {
    try {
      // Try to decrypt this header
      const encryptedHeader = headers.slice(i, i + encryptedHeaderSize);
      const headerCipher = xchacha20poly1305(headerKey, iv);
      const header = headerCipher.decrypt(encryptedHeader);

      // Parse header
      const view = new DataView(header.buffer, header.byteOffset);
      const offset = view.getUint32(0, true);
      const length = view.getUint32(4, true);
      const nonce = header.slice(8, 32);

      // Sanity check
      if (offset + length > data.length) {
        continue; // Invalid header, try next slot
      }

      // Try to decrypt the data
      const encrypted = data.slice(offset, offset + length);
      const cipher = xchacha20poly1305(dataKey, nonce);
      const decrypted = cipher.decrypt(encrypted);

      // Successfully decrypted!
      return new TextDecoder().decode(decrypted);
    } catch {
      // Wrong key for this slot, try next
      continue;
    }
  }

  // No valid slot found for this key
  return null;
}

// === NOSTR INTEGRATION ===

/**
 * Encode a blockcrypt payload for use in a Nostr event content field
 */
export function encodePayload(block: EncryptedBlock): string {
  return Buffer.from(JSON.stringify(block)).toString('base64');
}

/**
 * Decode a Nostr event content field to a blockcrypt payload
 */
export function decodePayload(content: string): EncryptedBlock {
  const json = Buffer.from(content, 'base64').toString('utf-8');
  return JSON.parse(json);
}
