# NIP-BC (Blockcrypt)

## Plausibly Deniable Encrypted Messages

`draft` `optional`

This NIP defines a new encrypted messaging format using **kind 2593** that provides plausible deniability through the blockcrypt protocol. Each message can contain multiple encrypted "slots" where different parties can decrypt different content depending on the key they possess.

### Motivation

Traditional encrypted messaging on Nostr (NIP-04, NIP-17, NIP-44) encrypts a single message to a single recipient. This NIP introduces a messaging format where:

1. **Slot 1**: Encrypted with NIP-44 conversation key → "decoy message" readable by anyone with the keypair
2. **Slot 2**: Encrypted with a custom password → "hidden message" readable only by those who know the password
3. **Indistinguishable headers**: It's cryptographically impossible to tell how many encrypted slots exist in a message

This provides **plausible deniability** - even if someone gains access to the Nostr private keys, they can only decrypt the decoy message. The hidden message remains secure behind a separate password that can be shared out-of-band.

### Event Structure

Events are **kind 2593** with the following structure:

```json
{
  "kind": 2593,
  "content": "<base64-encoded blockcrypt payload>",
  "tags": [
    ["p", "<recipient_pubkey>"],
    ["alt", "Encrypted message with plausible deniability"]
  ],
  "created_at": <unix_timestamp>,
  "pubkey": "<sender_pubkey>"
}
```

**Tags:**
- `p` tag: identifies the recipient's public key (required)
- `alt` tag: human-readable description per NIP-31 (required for custom kinds)

**Content format:**

The `content` field contains a base64-encoded blockcrypt payload with the following structure:

```
{
  "salt": "<base64>",      // 16-byte random salt
  "iv": "<base64>",        // 24-byte nonce for header encryption
  "headers": "<base64>",   // Encrypted headers (indistinguishable)
  "data": "<base64>"       // Encrypted message data (padded)
}
```

### Encryption Algorithm

The encryption uses a blockcrypt-style multi-slot approach:

1. **Key Derivation**: 
   - For Slot 1: Use NIP-44 conversation key derived from sender privkey + recipient pubkey
   - For Slot 2: Use a user-provided password string
   - Both are derived with HKDF-SHA256 using the message salt

2. **Multi-Slot Encryption**:
   - Each slot has its own encrypted header containing: offset (4 bytes) + length (4 bytes) + nonce (24 bytes)
   - Headers are encrypted with XChaCha20-Poly1305 using slot-specific keys
   - All headers are padded to a fixed length and indistinguishable from random data
   - Message data is encrypted with XChaCha20-Poly1305 and padded to obscure true length

3. **Plausible Deniability**:
   - Cannot determine how many slots exist by examining the ciphertext
   - Cannot prove which slot was successfully decrypted
   - Fake/decoy slots can be added by filling headers with random data

### Slot Types

**Slot 1 - NIP-44 Compatible Decoy:**
- Key: NIP-44 conversation key (ECDH-derived)
- Purpose: Decoy message readable by anyone with Nostr keys
- Compatible with standard Nostr encryption expectations

**Slot 2 - Password-Protected Hidden Message:**
- Key: User-provided password (shared out-of-band)
- Purpose: Hidden message with plausible deniability
- Only accessible to those who know the password

### Implementation Notes

1. **Nostr Compatibility**: The decoy message (Slot 1) uses standard NIP-44 key derivation, making it compatible with Nostr's existing encryption patterns.

2. **Security Considerations**:
   - The hidden message (Slot 2) security depends on password strength
   - Passwords should be shared through a secure out-of-band channel
   - Even with compromised Nostr keys, the hidden message remains secure
   - Forward secrecy is NOT provided (same limitations as NIP-44)

3. **Detection Resistance**: 
   - Headers are encrypted and padded to fixed sizes
   - Cannot distinguish between real slots and padding
   - Cannot determine total number of encrypted messages

4. **Use Cases**:
   - Journalists communicating with sources (decoy + real message)
   - Activists in hostile environments (plausible deniability)
   - Multi-party secrets (different keys reveal different content)
   - Dead drop protocols (password shared separately)

### Encryption Process

```typescript
// Pseudocode
const secrets = [
  { message: "Meeting at 5pm for coffee", key: nip44ConversationKey },
  { message: "The package is at location X", key: "secure-password-123" }
];

const payload = encrypt(secrets);
// payload.salt, payload.iv, payload.headers, payload.data

const event = {
  kind: 2593,
  content: base64Encode(JSON.stringify(payload)),
  tags: [["p", recipientPubkey], ["alt", "Encrypted message with plausible deniability"]],
  // ... standard event fields
};
```

### Decryption Process

```typescript
// With NIP-44 conversation key
const payload = JSON.parse(base64Decode(event.content));
const decoyMessage = decrypt(payload, nip44ConversationKey);
// → "Meeting at 5pm for coffee"

// With password
const hiddenMessage = decrypt(payload, "secure-password-123");
// → "The package is at location X"

// With wrong password
const result = decrypt(payload, "wrong-password");
// → null (no valid message found)
```

### Security Model

**Threat Model Protected Against:**
- ✅ Compromised Nostr private keys (hidden message remains secure)
- ✅ Relay surveillance (headers are indistinguishable)
- ✅ Traffic analysis on number of messages (cannot count slots)
- ✅ Coercion to reveal keys (can reveal only decoy message)

**Limitations (Inherited from NIP-44):**
- ❌ No forward secrecy
- ❌ No post-compromise security
- ❌ No post-quantum security
- ❌ Date/time metadata is public
- ❌ Message length partially leaked despite padding

**Additional Limitations:**
- ❌ Hidden message security depends on password strength
- ❌ No protection if both Nostr keys AND password are compromised
- ❌ Requires out-of-band password sharing for Slot 2

### Differences from NIP-04 and NIP-44

| Feature | NIP-04 | NIP-44 | NIP-BC (This) |
|---------|--------|--------|---------------|
| Encryption | AES-256-CBC | XChaCha20 | XChaCha20 (multi-slot) |
| Key Derivation | ECDH (unhashed) | ECDH + HKDF | ECDH + HKDF (+ password option) |
| Plausible Deniability | ❌ | ❌ | ✅ |
| Multiple Secrets | ❌ | ❌ | ✅ |
| Password Protection | ❌ | ❌ | ✅ (Slot 2+) |
| Detectable Slot Count | N/A | N/A | ❌ (Cannot detect) |
| NIP-44 Compatible | ❌ | ✅ | ✅ (Slot 1 only) |

### Client Implementation

Clients implementing this NIP should:

1. **Display UI for dual-mode messaging**:
   - Normal mode: Only decoy message (Slot 1)
   - Hidden mode: Decoy + hidden message (Slot 1 + 2)

2. **Password Management**:
   - Provide secure password input for hidden messages
   - Warn users about password strength
   - Never store passwords in local storage
   - Suggest out-of-band password sharing methods

3. **Message Display**:
   - Show decoy message by default (NIP-44 key)
   - Require password to reveal hidden message
   - Visual indicator when hidden message exists (optional)

4. **Compatibility**:
   - Events should fail gracefully in clients that don't support kind 2593
   - The `alt` tag provides fallback description per NIP-31

### Example Implementation

A reference implementation is available in this repository at:
- `/src/lib/blockcrypt.ts` - Core encryption/decryption
- `/src/hooks/useBlockcryptMessage.ts` - React hooks for sending/receiving
- `/src/components/BlockcryptMessageForm.tsx` - UI component

### Test Vectors

See `blockcrypt.test.ts` for comprehensive test vectors including:
- Valid encryption/decryption pairs
- Invalid password handling
- Multiple slot scenarios
- Edge cases and error conditions

### References

- [Blockcrypt Protocol](https://www.npmjs.com/package/blockcrypt)
- [NIP-44: Encrypted Payloads](https://github.com/nostr-protocol/nips/blob/master/44.md)
- [NIP-31: Dealing with Unknown Events](https://github.com/nostr-protocol/nips/blob/master/31.md)
- [NIP-01: Basic Protocol](https://github.com/nostr-protocol/nips/blob/master/01.md)
