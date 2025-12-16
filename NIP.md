# NIP-BC (Blockcrypt)

## Plausibly Deniable Encrypted Messages with Layered Encryption

`draft` `optional`

This NIP defines a new encrypted messaging format using **kind 2593** that provides plausible deniability through a layered encryption approach combining NIP-44 with blockcrypt-style multi-slot encryption.

### Motivation

Traditional encrypted messaging on Nostr (NIP-04, NIP-17, NIP-44) encrypts a single message to a single recipient. This NIP introduces a **layered messaging format**:

**OUTER LAYER** - NIP-44 encryption:
- Standard Nostr encryption that any NIP-44 compatible client can decrypt
- Provides transport-level security and relay compatibility
- Decrypts to reveal the inner blockcrypt structure

**INNER LAYER** - Blockcrypt multi-slot:
1. **Slot 0**: Empty password (no password) → "decoy message" readable by anyone who decrypts the outer NIP-44 layer
2. **Slot 1+**: Custom passwords → "hidden messages" readable only by those who know the specific passwords
3. **Indistinguishable headers**: It's cryptographically impossible to tell how many encrypted slots exist

This provides **layered plausible deniability**:
- NIP-44 layer provides standard Nostr encryption (anyone with keys can decrypt to inner block)
- Blockcrypt layer provides password-protected secrets (only those with passwords can read hidden messages)
- Even if someone gains access to Nostr private keys and decrypts the NIP-44 layer, they only see the decoy message (slot 0)
- Hidden messages (slot 1+) remain secure behind separate passwords shared out-of-band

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

The `content` field contains a **NIP-44 encrypted payload**. When decrypted with the NIP-44 conversation key, it reveals an inner blockcrypt structure (JSON):

```json
{
  "salt": "<base64>",      // 16-byte random salt
  "headers": "<base64>",   // Encrypted headers (indistinguishable, fixed size)
  "data": "<base64>"       // Encrypted message data (padded)
}
```

**Layered decryption process:**
1. Decrypt NIP-44 outer layer with conversation key → reveals inner blockcrypt JSON
2. Decrypt blockcrypt slot 0 with empty password → decoy message
3. Decrypt blockcrypt slot 1+ with custom password → hidden message(s)

### Encryption Algorithm

The encryption uses a **two-layer approach**:

#### Outer Layer - NIP-44 Encryption

1. **Conversation Key Derivation**:
   - Use NIP-44 standard: ECDH(sender_privkey, recipient_pubkey) → shared secret
   - Derive conversation key: HKDF-extract(shared_secret, salt="nip44-v2")

2. **NIP-44 Encryption**:
   - Generate random 24-byte nonce
   - Derive message key: HKDF-expand(conversation_key, nonce, "nip44-v2")
   - Encrypt inner blockcrypt JSON with XChaCha20-Poly1305
   - Format: `[version(1)] + [nonce(24)] + [ciphertext]`
   - Base64 encode the result

#### Inner Layer - Blockcrypt Multi-Slot

1. **Slot Key Derivation**:
   - For Slot 0: Empty password `""` (decoy message)
   - For Slot 1+: User-provided password strings (hidden messages)
   - Derive slot keys: HKDF-SHA256(password + ":slot:" + slot_number, salt, "inner-slot")

2. **Multi-Slot Encryption**:
   - Each slot has its own header: offset (4 bytes) + length (4 bytes) + nonce (24 bytes) = 48 bytes
   - All headers are stored in a fixed-size buffer (4 slots × 48 bytes = 192 bytes)
   - Unused header space is filled with random data (indistinguishable)
   - Each message is encrypted with XChaCha20-Poly1305 using its slot key
   - Message data is concatenated and padded to 64-byte boundaries

3. **Plausible Deniability**:
   - Headers are fixed size regardless of actual slot count
   - Cannot determine how many slots exist by examining the structure
   - Cannot prove which slot was successfully decrypted
   - Unused slots appear as random data (indistinguishable from encrypted slots)

### Slot Types

**Outer Layer - NIP-44:**
- Key: NIP-44 conversation key (ECDH-derived from sender + recipient keys)
- Purpose: Transport-level encryption, reveals inner blockcrypt structure
- Compatible with any NIP-44 client (though they won't understand the inner structure)

**Inner Layer - Slot 0 (Decoy):**
- Password: Empty string `""` (no password required)
- Purpose: Decoy message visible to anyone who decrypts the NIP-44 layer
- Automatically accessible after NIP-44 decryption

**Inner Layer - Slot 1+ (Hidden Messages):**
- Password: User-provided passwords (shared out-of-band)
- Purpose: Hidden messages with plausible deniability
- Only accessible to those who know the specific password for each slot
- Up to 3 additional hidden message slots (slots 1, 2, 3)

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
const messages = [
  { message: "Meeting at 5pm for coffee", password: "" },        // Slot 0 - decoy
  { message: "The package is at location X", password: "secret" } // Slot 1 - hidden
];

// Step 1: Create inner blockcrypt structure
const innerBlock = encryptInner(messages);
// innerBlock = { salt, headers, data }

// Step 2: Encrypt with NIP-44
const conversationKey = getConversationKey(senderPrivkey, recipientPubkey);
const nip44Payload = nip44Encrypt(JSON.stringify(innerBlock), conversationKey);

// Step 3: Publish to Nostr
const event = {
  kind: 2593,
  content: nip44Payload, // base64-encoded NIP-44 payload
  tags: [["p", recipientPubkey], ["alt", "Encrypted message with plausible deniability"]],
  // ... standard event fields
};
```

### Decryption Process

```typescript
// Step 1: Decrypt NIP-44 outer layer
const conversationKey = getConversationKey(recipientPrivkey, senderPubkey);
const innerJSON = nip44Decrypt(event.content, conversationKey);
const innerBlock = JSON.parse(innerJSON);
// innerBlock = { salt, headers, data }

// Step 2: Decrypt decoy (slot 0 - empty password)
const decoyMessage = decryptInner(innerBlock, "");
// → "Meeting at 5pm for coffee"

// Step 3: Decrypt hidden message (slot 1 - with password)
const hiddenMessage = decryptInner(innerBlock, "secret");
// → "The package is at location X"

// With wrong password
const result = decryptInner(innerBlock, "wrong-password");
// → null (no valid message found, plausible deniability!)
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
