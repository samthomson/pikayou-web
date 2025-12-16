/**
 * Blockcrypt Tests - Layered Encryption
 * 
 * Tests for the layered encryption approach:
 * - Outer: NIP-44
 * - Inner: Blockcrypt with slot 0 = empty password (decoy)
 */

import { describe, it, expect } from 'vitest';
import * as secp from '@noble/secp256k1';
import {
  getConversationKey,
  nip44Encrypt,
  nip44Decrypt,
  encryptInner,
  decryptInner,
  encrypt,
  decrypt,
  decryptOuter,
  NO_PASSWORD,
  type Message,
} from './blockcrypt';

describe('Blockcrypt - Layered Encryption', () => {
  describe('NIP-44 Layer (Outer)', () => {
    it('should derive the same conversation key for both parties', () => {
      const privA = secp.utils.randomSecretKey();
      const pubA = secp.getPublicKey(privA, true);
      const privB = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(privB, true);

      const keyAB = getConversationKey(privA, pubB);
      const keyBA = getConversationKey(privB, pubA);

      expect(keyAB).toEqual(keyBA);
    });

    it('should encrypt and decrypt with NIP-44', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      const message = 'Hello, NIP-44!';
      const encrypted = nip44Encrypt(message, conversationKey);
      const decrypted = nip44Decrypt(encrypted, conversationKey);

      expect(decrypted).toBe(message);
    });

    it('should fail with wrong key', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      const message = 'Secret message';
      const encrypted = nip44Encrypt(message, conversationKey);

      const wrongPriv = secp.utils.randomSecretKey();
      const wrongKey = getConversationKey(wrongPriv, pubB);

      expect(() => nip44Decrypt(encrypted, wrongKey)).toThrow();
    });
  });

  describe('Blockcrypt Layer (Inner)', () => {
    it('should encrypt and decrypt decoy message with empty password', () => {
      const decoyMessage = 'Meeting at 5pm for coffee';
      const messages: Message[] = [{ message: decoyMessage, password: NO_PASSWORD }];

      const innerBlock = encryptInner(messages);
      const decrypted = decryptInner(innerBlock, NO_PASSWORD);

      expect(decrypted).toBe(decoyMessage);
    });

    it('should encrypt and decrypt hidden message with password', () => {
      const hiddenMessage = 'The package is at location X';
      const password = 'secret-password-123';
      const messages: Message[] = [
        { message: 'Decoy', password: NO_PASSWORD },
        { message: hiddenMessage, password },
      ];

      const innerBlock = encryptInner(messages);
      const decrypted = decryptInner(innerBlock, password);

      expect(decrypted).toBe(hiddenMessage);
    });

    it('should return null for wrong password', () => {
      const messages: Message[] = [
        { message: 'Decoy', password: NO_PASSWORD },
        { message: 'Hidden', password: 'correct-password' },
      ];

      const innerBlock = encryptInner(messages);
      const result = decryptInner(innerBlock, 'wrong-password');

      expect(result).toBeNull();
    });

    it('should handle multiple slots with different passwords', () => {
      const messages: Message[] = [
        { message: 'Decoy message', password: NO_PASSWORD },
        { message: 'Hidden message 1', password: 'password1' },
        { message: 'Hidden message 2', password: 'password2' },
        { message: 'Hidden message 3', password: 'password3' },
      ];

      const innerBlock = encryptInner(messages);

      // Decrypt each slot
      expect(decryptInner(innerBlock, NO_PASSWORD)).toBe('Decoy message');
      expect(decryptInner(innerBlock, 'password1')).toBe('Hidden message 1');
      expect(decryptInner(innerBlock, 'password2')).toBe('Hidden message 2');
      expect(decryptInner(innerBlock, 'password3')).toBe('Hidden message 3');
    });

    it('should throw error for more than 4 slots', () => {
      const messages: Message[] = Array(5)
        .fill(null)
        .map((_, i) => ({
          message: `Message ${i}`,
          password: i === 0 ? NO_PASSWORD : `password-${i}`,
        }));

      expect(() => encryptInner(messages)).toThrow();
    });
  });

  describe('Full Layered Encryption', () => {
    it('should encrypt and decrypt with layered approach', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      const decoyMessage = 'Meeting at 5pm';
      const hiddenMessage = 'Location changed to park';
      const hiddenPassword = 'secret123';

      const messages: Message[] = [
        { message: decoyMessage, password: NO_PASSWORD },
        { message: hiddenMessage, password: hiddenPassword },
      ];

      // Encrypt
      const payload = encrypt(messages, conversationKey);

      // Decrypt decoy (empty password)
      const decryptedDecoy = decrypt(payload, conversationKey, NO_PASSWORD);
      expect(decryptedDecoy).toBe(decoyMessage);

      // Decrypt hidden (with password)
      const decryptedHidden = decrypt(payload, conversationKey, hiddenPassword);
      expect(decryptedHidden).toBe(hiddenMessage);

      // Wrong password returns null
      const wrongDecrypt = decrypt(payload, conversationKey, 'wrong-password');
      expect(wrongDecrypt).toBeNull();
    });

    it('should decrypt decoy by default (no password)', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      const decoyMessage = 'Public message';
      const messages: Message[] = [{ message: decoyMessage, password: NO_PASSWORD }];

      const payload = encrypt(messages, conversationKey);

      // Decrypt without password (should get decoy)
      const decrypted = decrypt(payload, conversationKey);
      expect(decrypted).toBe(decoyMessage);
    });

    it('should extract inner block', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      const messages: Message[] = [
        { message: 'Decoy', password: NO_PASSWORD },
        { message: 'Hidden', password: 'pass123' },
      ];

      const payload = encrypt(messages, conversationKey);
      const innerBlock = decryptOuter(payload, conversationKey);

      // Inner block should have structure
      expect(innerBlock).toHaveProperty('salt');
      expect(innerBlock).toHaveProperty('headers');
      expect(innerBlock).toHaveProperty('data');

      // Should be able to decrypt from inner block
      const decoy = decryptInner(innerBlock, NO_PASSWORD);
      const hidden = decryptInner(innerBlock, 'pass123');

      expect(decoy).toBe('Decoy');
      expect(hidden).toBe('Hidden');
    });

    it('should enforce empty password for first message', () => {
      const privA = secp.utils.randomSecretKey();
      const pubB = secp.getPublicKey(secp.utils.randomSecretKey(), true);
      const conversationKey = getConversationKey(privA, pubB);

      const messages: Message[] = [
        { message: 'Message', password: 'not-empty' }, // Wrong!
      ];

      expect(() => encrypt(messages, conversationKey)).toThrow(
        'First message must have empty password'
      );
    });
  });

  describe('Plausible Deniability', () => {
    it('should produce same-length headers regardless of slot count', () => {
      const messages1: Message[] = [
        { message: 'Decoy', password: NO_PASSWORD },
      ];

      const messages2: Message[] = [
        { message: 'Decoy', password: NO_PASSWORD },
        { message: 'Hidden', password: 'pass123' },
      ];

      const block1 = encryptInner(messages1);
      const block2 = encryptInner(messages2);

      const headers1 = Buffer.from(block1.headers, 'base64');
      const headers2 = Buffer.from(block2.headers, 'base64');

      // Headers should be the same length (padded to max)
      expect(headers1.length).toBe(headers2.length);
    });

    it('should not reveal slot count from ciphertext', () => {
      const block = encryptInner([
        { message: 'Decoy', password: NO_PASSWORD },
        { message: 'Hidden', password: 'secret' },
      ]);

      // Cannot determine from structure alone how many slots are used
      // (All slots are initialized with random data)
      expect(block).toHaveProperty('salt');
      expect(block).toHaveProperty('headers');
      expect(block).toHaveProperty('data');

      // Try decrypting non-existent slots (should just fail gracefully)
      const result = decryptInner(block, 'random-password-999');
      expect(result).toBeNull();
    });
  });
});
