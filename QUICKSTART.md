# 🚀 Quick Start Guide - Blockcrypt DM

Get started with plausibly deniable messaging in 5 minutes!

## What is Blockcrypt DM?

Blockcrypt DM lets you send **two messages in one** on Nostr:

1. **😊 Decoy Message** - Anyone with Nostr keys can see this
2. **🔐 Hidden Message** - Only people with the password can see this

**The magic?** Nobody can prove the hidden message exists!

## 📝 Step 1: Log In

1. Visit the app
2. Click **"Log In"** in the top-right corner
3. Connect with your Nostr extension (Alby, nos2x, etc.)

## 💌 Step 2: Send Your First Message

### Simple Message (Decoy Only)

1. Click the **"Send Message"** tab
2. Enter recipient's `npub` or public key
3. Write your decoy message: `"Hey! Want to grab coffee at 5pm?"`
4. Click **"Send Encrypted Message"**

✅ Done! The recipient will see your message when they decrypt it with their Nostr keys.

### Secret Message (Decoy + Hidden)

1. Click the **"Send Message"** tab
2. Enter recipient's `npub`
3. Write decoy message: `"Hey! Want to grab coffee at 5pm?"`
4. Toggle **"Add Hidden Message"** switch
5. Write hidden message: `"The meeting location has changed to the park"`
6. Set a password: `"our-secret-code-123"`
7. Click **"Send Encrypted Message"**

✅ Now you have **plausible deniability**! The recipient will see:
- Decoy with their Nostr keys: *"Hey! Want to grab coffee at 5pm?"*
- Hidden with the password: *"The meeting location has changed to the park"*

## 📬 Step 3: Read Messages

1. Click the **"Inbox"** tab
2. Click **"Decrypt Decoy Message"** on any message
3. See the decoy message (encrypted with Nostr keys)

### Reading Hidden Messages

1. After decrypting the decoy, look for the **"Hidden Message"** section
2. Enter the password (shared out-of-band, not on Nostr!)
3. Click **"Unlock"**
4. See the hidden message!

**No hidden message or wrong password?** Nothing happens - no error! This is the **plausible deniability** feature.

## 🎯 Use Cases

### For Journalists & Sources
```
Decoy: "Thanks for the coffee recommendation!"
Hidden: "The documents are in the shared drive"
Password: "watergate2024"
```

### For Activists
```
Decoy: "See you at the book club meeting"
Hidden: "Rally at city hall, 3pm Saturday"
Password: "freedom-now"
```

### For Privacy-Conscious Users
```
Decoy: "Happy birthday! Hope you have a great day!"
Hidden: "Wire transfer details: Account #12345..."
Password: "family-secret-code"
```

## 🔒 Security Best Practices

### ✅ DO

- **Use strong passwords** (12+ characters, mix of letters/numbers/symbols)
- **Share passwords out-of-band** (Signal, in-person, phone call - NOT on Nostr!)
- **Change passwords regularly** for sensitive communications
- **Use unique passwords** for each conversation
- **Delete sensitive messages** after reading (coming soon)

### ❌ DON'T

- **Don't use weak passwords** ("password123", "secret", etc.)
- **Don't share passwords on Nostr** (defeats plausible deniability!)
- **Don't reuse passwords** from other accounts
- **Don't rely on this for life-or-death situations** (use Signal/WhatsApp instead)
- **Don't forget passwords** (there's no recovery!)

## 💡 Pro Tips

### Password Sharing Ideas

1. **In-Person**: Tell them the password face-to-face
2. **Phone Call**: Say it during a private call
3. **Signal/WhatsApp**: Send via E2EE messaging app
4. **Pre-Shared**: Agree on passwords beforehand
5. **Code Words**: Use memorable phrases only you both know

### Message Strategy

1. **Decoy should be realistic** - Make it something you'd actually say
2. **Hidden should be concise** - Get to the point
3. **Context is key** - Hidden message can reference the decoy
4. **Timing matters** - Send at normal hours (don't be suspicious)

## 🔧 Troubleshooting

### "Failed to send message"

- ✅ Check you're logged in
- ✅ Verify recipient's pubkey is correct
- ✅ Make sure all fields are filled

### "Failed to decrypt decoy message"

- ✅ This message might not be for you
- ✅ Check your Nostr login
- ✅ Wait a moment and try again

### "Password doesn't unlock anything"

- ❓ Are you sure there's a hidden message?
- ❓ Is the password correct? (case-sensitive!)
- ❓ Did the sender actually add a hidden message?

**Remember:** With plausible deniability, you can't tell if a message has a hidden part or not!

## 🎓 Learn More

- **Technical Details**: See [NIP.md](./NIP.md)
- **Implementation**: See [IMPLEMENTATION.md](./IMPLEMENTATION.md)
- **Full Docs**: See [README.md](./README.md)

## 🆘 Need Help?

- 📖 Read the [README](./README.md) for detailed info
- 🐛 Found a bug? Open an issue on GitHub
- 💬 Questions? Ask on Nostr with `#blockcrypt`

## 🎉 You're Ready!

That's it! You now know how to:
- ✅ Send decoy messages
- ✅ Add hidden messages with passwords
- ✅ Read encrypted messages
- ✅ Practice good security

Start messaging with plausible deniability! 🔐⚡

---

**Remember**: This is a proof-of-concept. For high-risk situations, use established E2EE messaging apps.
