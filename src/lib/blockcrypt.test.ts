/**
 * Blockcrypt Tests
 * 
 * Validates the encryption/decryption functionality
 */

import { describe, it, expect } from 'vitest';
import { randomBytes } from '@noble/hashes/utils';
import {
  encrypt,
  decrypt,
  getConversationKey,
  encodePayload,
  decodePayload,
  type Secret,
} from './blockcrypt';
import * as secp from '@noble/secp256k1';

describe('Blockcrypt', () => {
  describe('getConversationKey', () => {
    it('should derive the same key for both parties', () => {
      const privA = secp.utils.randomSecretKey();
      const pubA = secp.getPublicKey(privA, true);
      const privB = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(privB, true);

      const keyAB = getConversationKey(privA, pubB);
      const keyBA = getConversationKey(privB, pubA);

      expect(keyAB).toEqual(keyBA);
    });

    it('should produce a 32-byte key', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);

      const key = getConversationKey(privA, pubB);

      expect(key).toHaveLength(32);
    });
  });

  describe('encrypt/decrypt with NIP-44 key', () => {
    it('should encrypt and decrypt a message with conversation key', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      const message = 'Hello, this is a test message!';
      const secrets: Secret[] = [{ message, key: conversationKey }];

      const encrypted = encrypt(secrets);
      const decrypted = decrypt(encrypted, conversationKey);

      expect(decrypted).toBe(message);
    });

    it('should return null for wrong key', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      const message = 'Secret message';
      const secrets: Secret[] = [{ message, key: conversationKey }];

      const encrypted = encrypt(secrets);
      const wrongKey = randomBytes(32);
      const decrypted = decrypt(encrypted, wrongKey);

      expect(decrypted).toBeNull();
    });
  });

  describe('encrypt/decrypt with password', () => {
    it('should encrypt and decrypt a message with password', () => {
      const password = 'my-secret-password-123';
      const message = 'Hidden message protected by password';
      const secrets: Secret[] = [{ message, key: password }];

      const encrypted = encrypt(secrets);
      const decrypted = decrypt(encrypted, password);

      expect(decrypted).toBe(message);
    });

    it('should return null for wrong password', () => {
      const password = 'correct-password';
      const message = 'Secret message';
      const secrets: Secret[] = [{ message, key: password }];

      const encrypted = encrypt(secrets);
      const decrypted = decrypt(encrypted, 'wrong-password');

      expect(decrypted).toBeNull();
    });
  });

  describe('multi-slot encryption', () => {
    it('should encrypt and decrypt multiple messages with different keys', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);
      const password = 'hidden-password';

      const decoyMessage = 'Meeting at 5pm for coffee';
      const hiddenMessage = 'The package is at location X';

      const secrets: Secret[] = [
        { message: decoyMessage, key: conversationKey },
        { message: hiddenMessage, key: password },
      ];

      const encrypted = encrypt(secrets);

      // Decrypt with conversation key
      const decryptedDecoy = decrypt(encrypted, conversationKey);
      expect(decryptedDecoy).toBe(decoyMessage);

      // Decrypt with password
      const decryptedHidden = decrypt(encrypted, password);
      expect(decryptedHidden).toBe(hiddenMessage);

      // Wrong password returns null
      const wrongDecrypt = decrypt(encrypted, 'wrong-password');
      expect(wrongDecrypt).toBeNull();
    });

    it('should handle up to 4 slots', () => {
      const messages = [
        'Message 1',
        'Message 2',
        'Message 3',
        'Message 4',
      ];

      const passwords = ['pass1', 'pass2', 'pass3', 'pass4'];

      const secrets: Secret[] = messages.map((msg, i) => ({
        message: msg,
        key: passwords[i],
      }));

      const encrypted = encrypt(secrets);

      // Verify each slot can be decrypted
      for (let i = 0; i < 4; i++) {
        const decrypted = decrypt(encrypted, passwords[i]);
        expect(decrypted).toBe(messages[i]);
      }
    });

    it('should throw error for more than 4 slots', () => {
      const secrets: Secret[] = Array(5)
        .fill(null)
        .map((_, i) => ({
          message: `Message ${i}`,
          key: `password-${i}`,
        }));

      expect(() => encrypt(secrets)).toThrow();
    });

    it('should throw error for empty secrets array', () => {
      expect(() => encrypt([])).toThrow();
    });
  });

  describe('payload encoding', () => {
    it('should encode and decode payload for Nostr event', () => {
      const password = 'test-password';
      const message = 'Test message';
      const secrets: Secret[] = [{ message, key: password }];

      const encrypted = encrypt(secrets);
      const encoded = encodePayload(encrypted);

      // Verify it's base64
      expect(typeof encoded).toBe('string');
      expect(encoded.length).toBeGreaterThan(0);

      // Decode and verify
      const decoded = decodePayload(encoded);
      expect(decoded).toEqual(encrypted);

      // Decrypt from decoded payload
      const decrypted = decrypt(decoded, password);
      expect(decrypted).toBe(message);
    });
  });

  describe('plausible deniability', () => {
    it('should produce indistinguishable ciphertext', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      // Encrypt with 1 slot
      const encrypted1 = encrypt([
        { message: 'Message', key: conversationKey },
      ]);

      // Encrypt with 2 slots
      const encrypted2 = encrypt([
        { message: 'Message', key: conversationKey },
        { message: 'Hidden', key: 'password' },
      ]);

      // Headers should be the same length (padded)
      const headers1 = Buffer.from(encrypted1.headers, 'base64');
      const headers2 = Buffer.from(encrypted2.headers, 'base64');
      expect(headers1.length).toBe(headers2.length);

      // Cannot determine number of slots from header length alone
      // (This is a design feature - headers are padded to max size)
    });
  });
});
