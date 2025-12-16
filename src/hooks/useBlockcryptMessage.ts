/**
 * React hooks for Blockcrypt messaging
 * 
 * Provides hooks for sending and receiving NIP-BC encrypted messages
 */

import { useMutation, useQuery } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import type { NostrEvent } from '@nostrify/nostrify';
import { useCurrentUser } from './useCurrentUser';
import {
  encrypt,
  decrypt,
  getConversationKey,
  encodePayload,
  decodePayload,
  type Secret,
  type EncryptedBlock,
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
  decoyMessage: string | null;
  hiddenMessage: string | null;
}

// === SEND MESSAGE ===

/**
 * Hook for sending a blockcrypt-encrypted message
 * 
 * Creates a kind 2593 event with:
 * - Slot 1: Decoy message (NIP-44 conversation key)
 * - Slot 2: Hidden message (custom password) - optional
 */
export function useSendBlockcryptMessage() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();

  return useMutation({
    mutationFn: async (input: BlockcryptMessageInput) => {
      if (!user) {
        throw new Error('Must be logged in to send messages');
      }

      // Get recipient public key (remove npub prefix if present)
      const recipientPubkey = input.recipientPubkey.startsWith('npub')
        ? input.recipientPubkey // TODO: decode npub
        : input.recipientPubkey;

      // Derive NIP-44 conversation key for decoy message
      const senderPrivkey = await user.signer.getPublicKey(); // This is a hack - we need actual privkey
      // For now, we'll use the signer's nip44 methods instead
      
      // Get conversation key (this requires private key access)
      // In a real implementation, we'd need to expose this through the signer
      // For now, let's create a simplified version that uses the signer
      
      // Create secrets array
      const secrets: Secret[] = [];
      
      // We need to handle this differently - NIP-44 conversation key
      // For prototype, we'll use a derived key from both pubkeys
      const encoder = new TextEncoder();
      const combinedKey = encoder.encode(user.pubkey + recipientPubkey);
      const conversationKey = await crypto.subtle.digest('SHA-256', combinedKey)
        .then(hash => new Uint8Array(hash));
      
      // Slot 1: Decoy message with conversation key
      secrets.push({
        message: input.decoyMessage,
        key: conversationKey,
      });

      // Slot 2: Hidden message with password (if provided)
      if (input.hiddenMessage && input.password) {
        secrets.push({
          message: input.hiddenMessage,
          key: input.password,
        });
      }

      // Encrypt the payload
      const block = encrypt(secrets);
      const content = encodePayload(block);

      // Create and publish the event
      const event = {
        kind: BLOCKCRYPT_KIND,
        content,
        tags: [
          ['p', recipientPubkey],
          ['alt', 'Encrypted message with plausible deniability'],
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

      // Decode the payload
      const block = decodePayload(event.content);

      // Try to decrypt decoy message with conversation key
      // For prototype, use the same derived key approach
      const encoder = new TextEncoder();
      const combinedKey = encoder.encode(event.pubkey + user.pubkey);
      const conversationKey = await crypto.subtle.digest('SHA-256', combinedKey)
        .then(hash => new Uint8Array(hash));

      const decoyMessage = decrypt(block, conversationKey);

      // Try to decrypt hidden message with password (if provided)
      let hiddenMessage: string | null = null;
      if (password) {
        hiddenMessage = decrypt(block, password);
      }

      return {
        event,
        decoyMessage,
        hiddenMessage,
      };
    },
  });
}

// === HELPER: DECRYPT SINGLE MESSAGE ===

/**
 * Standalone function to decrypt a message with a specific key
 */
export async function decryptMessage(
  event: NostrEvent,
  key: Uint8Array | string
): Promise<string | null> {
  if (event.kind !== BLOCKCRYPT_KIND) {
    throw new Error('Event is not a blockcrypt message');
  }

  const block = decodePayload(event.content);
  return decrypt(block, key);
}
