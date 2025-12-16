# Blockcrypt DM - Plausibly Deniable Messaging on Nostr

![Blockcrypt DM](https://img.shields.io/badge/NIP-BC-blue)
![License](https://img.shields.io/badge/license-Public%20Domain-green)
[![Vibed with Shakespeare](https://img.shields.io/badge/Vibed%20with-Shakespeare-purple)](https://shakespeare.diy)

> Hide secret messages within innocent communications on Nostr. Two layers of encryption. One visible, one invisible.

## 🎯 Overview

**Blockcrypt DM** is a proof-of-concept Nostr client that implements **NIP-BC** (Blockcrypt Protocol) for plausibly deniable encrypted messaging. Each message can contain:

1. **Decoy Message** (Slot 1) - Encrypted with NIP-44 conversation key, readable by anyone with Nostr keys
2. **Hidden Message** (Slot 2+) - Encrypted with a custom password, only accessible to those who know it

The encryption makes it cryptographically impossible to prove that a hidden message exists, providing true plausible deniability.

## ✨ Features

- 🔐 **Multi-layer Encryption** - Up to 4 independent encrypted "slots" per message
- 👁️ **Plausible Deniability** - Cannot determine how many encrypted messages exist
- 🔑 **NIP-44 Compatible** - Decoy messages use standard Nostr encryption
- 🎨 **Beautiful UI** - Modern, responsive interface with dark mode
- ⚡ **Built on Nostr** - Fully decentralized using the Nostr protocol
- 🧪 **Well Tested** - Comprehensive test suite for cryptographic operations

## 🚀 Quick Start

### Try It Online

Visit the live demo: [https://blockcrypt-dm.example.com](https://blockcrypt-dm.example.com)

### Run Locally

```bash
# Clone the repository
git clone https://github.com/yourusername/blockcrypt-dm.git
cd blockcrypt-dm

# Install dependencies
npm install

# Start development server
npm run dev
```

## 📖 How It Works

### Encryption Process

1. **Write two messages**
   - A decoy message (visible to anyone with your Nostr keys)
   - An optional hidden message (password-protected)

2. **Set a password**
   - Choose a strong password for the hidden message
   - Share this password out-of-band (not on Nostr)

3. **Send encrypted**
   - Both messages are encrypted into a single Nostr event (kind 2593)
   - Headers are indistinguishable - cannot tell how many secrets exist

### Decryption Process

1. **Decrypt with keys**
   - Standard NIP-44 decryption reveals the decoy message
   - Works with any Nostr client that supports NIP-44

2. **Enter password (optional)**
   - If you have the password, reveal the hidden message
   - Wrong password = no error, just no message (plausible deniability)

3. **Plausible deniability**
   - Even if someone gains access to your Nostr keys, they only see the decoy
   - No proof that a hidden message exists at all

## 🔒 Security Model

### ✅ Protected Against

- Compromised Nostr private keys (hidden message remains secure)
- Relay surveillance (headers are indistinguishable)
- Traffic analysis on number of messages (cannot count slots)
- Coercion to reveal keys (can reveal only decoy message)

### ❌ Limitations

Inherited from NIP-44:
- No forward secrecy
- No post-compromise security
- No post-quantum security
- Date/time metadata is public
- Message length partially leaked despite padding

Additional limitations:
- Hidden message security depends on password strength
- No protection if both Nostr keys AND password are compromised
- Requires out-of-band password sharing for hidden messages

## 🏗️ Technical Details

### Event Structure

```json
{
  "kind": 2593,
  "content": "<base64-encoded blockcrypt payload>",
  "tags": [
    ["p", "<recipient_pubkey>"],
    ["alt", "Encrypted message with plausible deniability"]
  ]
}
```

### Payload Format

```typescript
{
  "salt": "<base64>",      // 16-byte random salt
  "iv": "<base64>",        // 24-byte nonce for header encryption
  "headers": "<base64>",   // Encrypted headers (indistinguishable)
  "data": "<base64>"       // Encrypted message data (padded)
}
```

### Cryptographic Primitives

- **Key Derivation**: HKDF-SHA256
- **Encryption**: XChaCha20-Poly1305
- **NIP-44 Compatibility**: ECDH + HKDF for conversation keys
- **Padding**: Variable padding to 64-byte boundaries

## 🛠️ Development

### Project Structure

```
src/
├── lib/
│   ├── blockcrypt.ts          # Core encryption/decryption
│   └── blockcrypt.test.ts     # Test suite
├── hooks/
│   └── useBlockcryptMessage.ts # React hooks for messaging
├── components/
│   ├── BlockcryptMessageForm.tsx  # Send message UI
│   └── BlockcryptMessageList.tsx  # Inbox UI
└── pages/
    └── Index.tsx              # Landing page
```

### Running Tests

```bash
# Run all tests
npm test

# Run only blockcrypt tests
npm run test -- blockcrypt
```

### Building

```bash
# Build for production
npm run build

# Output will be in dist/
```

## 📚 NIP-BC Specification

See [NIP.md](./NIP.md) for the complete specification of the Blockcrypt protocol.

Key sections:
- Event structure and tags
- Encryption/decryption algorithms
- Security model and limitations
- Differences from NIP-04 and NIP-44
- Implementation guidelines

## 🤝 Use Cases

- **Journalists & Sources** - Hide sensitive communications within innocent messages
- **Activists** - Communicate securely in hostile environments with plausible deniability
- **Privacy-Conscious Users** - Additional layer of security beyond standard Nostr encryption
- **Research & Education** - Demonstrate advanced cryptographic techniques

## ⚠️ Disclaimer

This is a **proof-of-concept** implementation for research and educational purposes. While the cryptography is sound, this software has not undergone a professional security audit.

**Do not rely on this for life-or-death situations.** For high-risk scenarios, use specialized E2EE messaging software.

## 🙏 Acknowledgments

- [Blockcrypt](https://www.npmjs.com/package/blockcrypt) - Original blockcrypt protocol
- [NIP-44](https://github.com/nostr-protocol/nips/blob/master/44.md) - Nostr encryption standard
- [Noble Cryptography](https://github.com/paulmillr/noble-ciphers) - Cryptographic primitives
- [Shakespeare](https://shakespeare.diy) - AI-powered development platform

## 📄 License

Public Domain - This work is dedicated to the public domain under CC0 1.0 Universal.

## 🔗 Links

- **Live Demo**: [https://blockcrypt-dm.example.com](https://blockcrypt-dm.example.com)
- **NIP-BC Spec**: [NIP.md](./NIP.md)
- **Nostr Protocol**: [https://nostr.com](https://nostr.com)
- **Blockcrypt Library**: [https://www.npmjs.com/package/blockcrypt](https://www.npmjs.com/package/blockcrypt)

---

**Built with ⚡ and 🔐 on Nostr**
