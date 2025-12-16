/**
 * React hooks for Blockcrypt messaging - Layered Encryption
 * 
 * Uses layered approach:
 * - Outer: NIP-44 encryption (anyone with keys can decrypt to inner block)
 * - Inner: Blockcrypt multi-slot
 *   - Slot 0: Empty password (decoy - publicly readable within NIP-44)
 *   - Slot 1+: Custom passwords (hidden messages)
 */

import { useMutation, useQuery } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import type { NostrEvent } from '@nostrify/nostrify';
import { useCurrentUser } from './useCurrentUser';
import {
  encrypt,
  decrypt,
  decryptOuter,
  getConversationKey,
  NO_PASSWORD,
  type Message,
  type InnerBlock,
} from '@/lib/blockcrypt';

const BLOCKCRYPT_KIND = 2593;

// === TYPES ===

export interface BlockcryptMessageInput {
  recipientPubkey: string;
  decoyMessage: string;
  hiddenMessage?: string;
  password?: string;
}

export interface DecryptedBlockcryptMessage {
  event: NostrEvent;
  innerBlock: InnerBlock | null;
  decoyMessage: string | null;
  hiddenMessage: string | null;
}

// === SEND MESSAGE ===

/**
 * Hook for sending a blockcrypt-encrypted message
 * 
 * Creates a kind 2593 event with layered encryption:
 * - NIP-44 outer layer
 * - Blockcrypt inner layer with:
 *   - Slot 0: Decoy (empty password)
 *   - Slot 1: Hidden (custom password) - optional
 */
export function useSendBlockcryptMessage() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();

  return useMutation({
    mutationFn: async (input: BlockcryptMessageInput) => {
      if (!user) {
        throw new Error('Must be logged in to send messages');
      }

      // Get recipient public key
      const recipientPubkey = input.recipientPubkey.startsWith('npub')
        ? input.recipientPubkey // TODO: decode npub
        : input.recipientPubkey;

      // For prototype: derive conversation key from combined pubkeys
      // In production, this should use proper NIP-44 signer methods
      const encoder = new TextEncoder();
      const combinedKey = encoder.encode(user.pubkey + recipientPubkey);
      const conversationKey = await crypto.subtle
        .digest('SHA-256', combinedKey)
        .then((hash) => new Uint8Array(hash));

      // Create messages array
      const messages: Message[] = [];

      // Slot 0: Decoy message (empty password)
      messages.push({
        message: input.decoyMessage,
        password: NO_PASSWORD,
      });

      // Slot 1: Hidden message (custom password) - if provided
      if (input.hiddenMessage && input.password) {
        messages.push({
          message: input.hiddenMessage,
          password: input.password,
        });
      }

      // Encrypt with layered approach
      const content = encrypt(messages, conversationKey);

      // Create and publish the event
      const event = {
        kind: BLOCKCRYPT_KIND,
        content,
        tags: [
          ['p', recipientPubkey],
          ['alt', 'Encrypted message with plausible deniability (NIP-BC)'],
        ],
      };

      await nostr.event(event);
      return event;
    },
  });
}

// === RECEIVE MESSAGES ===

/**
 * Hook for querying blockcrypt messages for the current user
 */
export function useBlockcryptMessages(options?: { limit?: number }) {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();

  return useQuery({
    queryKey: ['blockcrypt-messages', user?.pubkey, options?.limit],
    queryFn: async (c) => {
      if (!user) {
        return [];
      }

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);

      // Query messages sent to us
      const events = await nostr.query(
        [
          {
            kinds: [BLOCKCRYPT_KIND],
            '#p': [user.pubkey],
            limit: options?.limit ?? 50,
          },
        ],
        { signal }
      );

      return events;
    },
    enabled: !!user,
  });
}

// === DECRYPT MESSAGE ===

/**
 * Hook for decrypting a blockcrypt message
 * 
 * First decrypts NIP-44 outer layer to get inner block,
 * then decrypts inner block with passwords:
 * - Empty password → decoy message (slot 0)
 * - Custom password → hidden message (slot 1+)
 */
export function useDecryptBlockcryptMessage() {
  const { user } = useCurrentUser();

  return useMutation({
    mutationFn: async ({
      event,
      password,
    }: {
      event: NostrEvent;
      password?: string;
    }): Promise<DecryptedBlockcryptMessage> => {
      if (!user) {
        throw new Error('Must be logged in to decrypt messages');
      }

      // Derive conversation key
      const encoder = new TextEncoder();
      const combinedKey = encoder.encode(event.pubkey + user.pubkey);
      const conversationKey = await crypto.subtle
        .digest('SHA-256', combinedKey)
        .then((hash) => new Uint8Array(hash));

      try {
        // Decrypt NIP-44 outer layer to get inner block
        const innerBlock = decryptOuter(event.content, conversationKey);

        // Decrypt decoy message (empty password - slot 0)
        const decoyMessage = decrypt(
          event.content,
          conversationKey,
          NO_PASSWORD
        );

        // Decrypt hidden message (custom password - slot 1+) if password provided
        let hiddenMessage: string | null = null;
        if (password) {
          hiddenMessage = decrypt(event.content, conversationKey, password);
        }

        return {
          event,
          innerBlock,
          decoyMessage,
          hiddenMessage,
        };
      } catch (error) {
        console.error('Failed to decrypt message:', error);
        return {
          event,
          innerBlock: null,
          decoyMessage: null,
          hiddenMessage: null,
        };
      }
    },
  });
}

// === HELPER: DECRYPT SINGLE MESSAGE ===

/**
 * Standalone function to decrypt a message with a specific password
 * 
 * Use empty string for decoy (slot 0)
 * Use custom password for hidden messages (slot 1+)
 */
export async function decryptMessage(
  event: NostrEvent,
  conversationKey: Uint8Array,
  password: string = NO_PASSWORD
): Promise<string | null> {
  if (event.kind !== BLOCKCRYPT_KIND) {
    throw new Error('Event is not a blockcrypt message');
  }

  return decrypt(event.content, conversationKey, password);
}

// === EXPORTS ===

export { NO_PASSWORD };
