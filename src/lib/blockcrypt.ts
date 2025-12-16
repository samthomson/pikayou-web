/**
 * Nostr Blockcrypt Library - Layered Encryption
 *
 * Implements NIP-BC with layered approach:
 * - OUTER: Standard NIP-44 encryption (Nostr transport)
 * - INNER: Blockcrypt-style multi-slot content
 *   - Slot 0: Empty password → decoy message (anyone can read)
 *   - Slot 1+: User password → hidden messages (password-protected)
 *
 * This provides:
 * 1. NIP-44 compatibility (outer layer)
 * 2. Plausible deniability (inner blockcrypt structure)
 * 3. Easy decoy access (empty password always works)
 * 4. Hidden messages (require specific passwords)
 */

// Use noble packages that come with nostr-tools to avoid version conflicts
import { xchacha20poly1305 } from 'https://esm.sh/@noble/ciphers@1.0.0/chacha';
import { hkdf } from 'https://esm.sh/@noble/hashes@1.5.0/hkdf';
import { sha256 } from 'https://esm.sh/@noble/hashes@1.5.0/sha256';
import { randomBytes } from 'https://esm.sh/@noble/hashes@1.5.0/utils';
import * as secp from 'https://esm.sh/@noble/secp256k1@2.1.0';
import { Buffer } from 'buffer';

// === CONSTANTS ===

const SLOT_COUNT = 4;
const HEADER_SIZE = 48; // offset (4) + length (4) + nonce (24) + padding (16)
const NO_PASSWORD = ''; // Empty password for decoy slot

// === TYPES ===

export interface InnerBlock {
  salt: string; // base64
  headers: string; // base64 - fixed size, indistinguishable
  data: string; // base64 - padded
}

export interface Message {
  message: string;
  password: string; // Empty string for decoy, custom for hidden
}

// === INNER LAYER: Blockcrypt-style multi-slot encryption ===

/**
 * Derive a key for a specific slot using password and salt
 */
function deriveSlotKey(
  password: string,
  salt: Uint8Array,
  slot: number
): Uint8Array {
  const input = new TextEncoder().encode(password + ':slot:' + slot);
  return hkdf(sha256, input, salt, new TextEncoder().encode('inner-slot'), 32);
}

/**
 * Encrypt messages into inner blockcrypt structure
 *
 * Slot 0 should use empty password for decoy message (public within NIP-44)
 * Slot 1+ use custom passwords for hidden messages
 */
export function encryptInner(messages: Message[]): InnerBlock {
  if (messages.length === 0 || messages.length > SLOT_COUNT) {
    throw new Error(`Must have 1-${SLOT_COUNT} messages`);
  }

  const salt = randomBytes(16);
  const headers = new Uint8Array(SLOT_COUNT * HEADER_SIZE);
  const dataChunks: Uint8Array[] = [];
  let dataOffset = 0;

  // Fill headers with random data initially (indistinguishable)
  crypto.getRandomValues(headers);

  // Encrypt each message into its slot
  for (let slot = 0; slot < messages.length && slot < SLOT_COUNT; slot++) {
    const { message, password } = messages[slot];
    const key = deriveSlotKey(password, salt, slot);
    const nonce = randomBytes(24);

    // Encrypt the message
    const cipher = xchacha20poly1305(key, nonce);
    const encrypted = cipher.encrypt(new TextEncoder().encode(message));

    // Write header for this slot
    const headerOffset = slot * HEADER_SIZE;
    const headerView = new DataView(headers.buffer, headerOffset);
    headerView.setUint32(0, dataOffset, true); // offset
    headerView.setUint32(4, encrypted.length, true); // length
    headers.set(nonce, headerOffset + 8); // nonce at bytes 8-31

    dataChunks.push(encrypted);
    dataOffset += encrypted.length;
  }

  // Combine data and pad to obscure true length
  const totalData = dataChunks.reduce((sum, d) => sum + d.length, 0);
  const paddedLength = Math.ceil(totalData / 64) * 64 + 64;
  const data = new Uint8Array(paddedLength);

  let pos = 0;
  for (const chunk of dataChunks) {
    data.set(chunk, pos);
    pos += chunk.length;
  }
  // Fill rest with random
  data.set(randomBytes(paddedLength - pos), pos);

  return {
    salt: Buffer.from(salt).toString('base64'),
    headers: Buffer.from(headers).toString('base64'),
    data: Buffer.from(data).toString('base64'),
  };
}

/**
 * Decrypt a message from inner block using password
 *
 * Empty password decrypts slot 0 (decoy)
 * Custom passwords decrypt slot 1+ (hidden messages)
 *
 * Returns null if password doesn't match any slot
 */
export function decryptInner(block: InnerBlock, password: string): string | null {
  const salt = new Uint8Array(Buffer.from(block.salt, 'base64'));
  const headers = new Uint8Array(Buffer.from(block.headers, 'base64'));
  const data = new Uint8Array(Buffer.from(block.data, 'base64'));

  // Try each slot
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    try {
      const key = deriveSlotKey(password, salt, slot);
      const headerOffset = slot * HEADER_SIZE;
      const headerView = new DataView(
        headers.buffer,
        headers.byteOffset + headerOffset
      );
      const dataOffset = headerView.getUint32(0, true);
      const dataLength = headerView.getUint32(4, true);
      const nonce = headers.slice(headerOffset + 8, headerOffset + 32);

      // Sanity check
      if (dataOffset + dataLength > data.length) continue;

      // Try to decrypt
      const encrypted = data.slice(dataOffset, dataOffset + dataLength);
      const cipher = xchacha20poly1305(key, nonce);
      const decrypted = cipher.decrypt(encrypted);

      return new TextDecoder().decode(decrypted);
    } catch {
      // Wrong password for this slot, try next
      continue;
    }
  }

  return null; // No valid slot found
}

// === OUTER LAYER: NIP-44 encryption ===

/**
 * Get NIP-44 conversation key between two parties
 */
export function getConversationKey(
  privateKey: Uint8Array,
  publicKey: Uint8Array
): Uint8Array {
  const sharedPoint = secp.getSharedSecret(privateKey, publicKey);
  const sharedX = sharedPoint.slice(1, 33);
  return hkdf(
    sha256,
    sharedX,
    new TextEncoder().encode('nip44-v2'),
    new Uint8Array(),
    32
  );
}

/**
 * Encrypt plaintext with NIP-44
 */
export function nip44Encrypt(
  plaintext: string,
  conversationKey: Uint8Array
): string {
  const nonce = randomBytes(24);
  const messageKey = hkdf(
    sha256,
    conversationKey,
    nonce,
    new TextEncoder().encode('nip44-v2'),
    32
  );
  const ciphertext = xchacha20poly1305(messageKey, nonce).encrypt(
    new TextEncoder().encode(plaintext)
  );

  // Format: [version(1)] + [nonce(24)] + [ciphertext]
  const result = new Uint8Array(1 + 24 + ciphertext.length);
  result[0] = 2; // version
  result.set(nonce, 1);
  result.set(ciphertext, 25);

  return Buffer.from(result).toString('base64');
}

/**
 * Decrypt NIP-44 payload
 */
export function nip44Decrypt(
  payload: string,
  conversationKey: Uint8Array
): string {
  const data = new Uint8Array(Buffer.from(payload, 'base64'));

  if (data[0] !== 2) {
    throw new Error('Unsupported NIP-44 version');
  }

  const nonce = data.slice(1, 25);
  const ciphertext = data.slice(25);
  const messageKey = hkdf(
    sha256,
    conversationKey,
    nonce,
    new TextEncoder().encode('nip44-v2'),
    32
  );

  const decrypted = xchacha20poly1305(messageKey, nonce).decrypt(ciphertext);
  return new TextDecoder().decode(decrypted);
}

// === HIGH-LEVEL API ===

/**
 * Encrypt messages with layered approach:
 * 1. Create inner blockcrypt block
 * 2. Encrypt with NIP-44
 *
 * First message should have empty password (decoy)
 * Additional messages have custom passwords (hidden)
 */
export function encrypt(
  messages: Message[],
  conversationKey: Uint8Array
): string {
  // Validate first message has empty password (decoy)
  if (messages.length > 0 && messages[0].password !== NO_PASSWORD) {
    throw new Error('First message must have empty password (decoy slot)');
  }

  // Create inner blockcrypt structure
  const innerBlock = encryptInner(messages);
  const innerContent = JSON.stringify(innerBlock);

  // Encrypt with NIP-44
  return nip44Encrypt(innerContent, conversationKey);
}

/**
 * Decrypt NIP-44 payload and extract inner block
 */
export function decryptOuter(
  payload: string,
  conversationKey: Uint8Array
): InnerBlock {
  const decrypted = nip44Decrypt(payload, conversationKey);
  return JSON.parse(decrypted);
}

/**
 * Decrypt a specific message from the payload
 *
 * Use empty password for decoy (slot 0)
 * Use custom password for hidden messages (slot 1+)
 */
export function decrypt(
  payload: string,
  conversationKey: Uint8Array,
  password: string = NO_PASSWORD
): string | null {
  try {
    const innerBlock = decryptOuter(payload, conversationKey);
    return decryptInner(innerBlock, password);
  } catch (error) {
    console.error('Decryption failed:', error);
    return null;
  }
}

// === EXPORTS ===

export { NO_PASSWORD };
