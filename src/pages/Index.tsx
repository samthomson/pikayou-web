/**
 * Blockcrypt DM - Landing Page
 *
 * A beautiful, immersive introduction to plausibly deniable messaging on Nostr
 */

import { useSeoMeta } from '@unhead/react';
import { Shield, Lock, Eye, EyeOff, Key, MessageSquare, Zap, Github } from 'lucide-react';
import { LoginArea } from '@/components/auth/LoginArea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Temporarily stub out components to debug
const BlockcryptMessageForm = () => <div className="p-8 text-center">Message Form Component</div>;
const BlockcryptMessageList = () => <div className="p-8 text-center">Message List Component</div>;

const Index = () => {
  console.log('🚀 Blockcrypt DM Index page loading...');
  const { user } = useCurrentUser();

  useSeoMeta({
    title: 'Blockcrypt DM - Plausibly Deniable Messaging on Nostr',
    description:
      'Send encrypted messages on Nostr with plausible deniability. Hide secret messages within innocent-looking communications using layered blockcrypt encryption.',
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-950 dark:via-blue-950 dark:to-purple-950">
      {/* Hero Section */}
      <header className="relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400/20 dark:bg-blue-600/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-400/20 dark:bg-purple-600/20 rounded-full blur-3xl animate-pulse delay-1000" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
          {/* Login Area */}
          <div className="absolute top-8 right-8">
            <LoginArea className="max-w-60" />
          </div>

          {/* Hero Content */}
          <div className="text-center space-y-8 py-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                NIP-BC: Blockcrypt Protocol
              </span>
            </div>

            <h1 className="text-6xl sm:text-7xl font-bold tracking-tight">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 dark:from-blue-400 dark:via-purple-400 dark:to-pink-400">
                Plausibly Deniable
              </span>
              <br />
              <span className="text-slate-900 dark:text-slate-100">
                Messaging
              </span>
            </h1>

            <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Hide secret messages within innocent communications on Nostr.
              Two layers of encryption. One visible, one invisible.
            </p>

            <div className="flex items-center justify-center gap-4 flex-wrap">
              <Button size="lg" className="gap-2" asChild>
                <a href="#app">
                  <MessageSquare className="h-5 w-5" />
                  Start Messaging
                </a>
              </Button>
              <Button size="lg" variant="outline" className="gap-2" asChild>
                <a
                  href="https://github.com/yourusername/blockcrypt-dm"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Github className="h-5 w-5" />
                  View on GitHub
                </a>
              </Button>
            </div>
          </div>

          {/* Feature Cards */}
          <div className="grid md:grid-cols-3 gap-6 mt-16">
            <Card className="border-2 hover:border-blue-500 dark:hover:border-blue-400 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/20">
              <CardHeader>
                <div className="h-12 w-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mb-4">
                  <Eye className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <CardTitle>Decoy Messages</CardTitle>
                <CardDescription>
                  A visible message encrypted with standard NIP-44. Anyone with Nostr keys can decrypt it.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 hover:border-purple-500 dark:hover:border-purple-400 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/20">
              <CardHeader>
                <div className="h-12 w-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-4">
                  <EyeOff className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
                <CardTitle>Hidden Messages</CardTitle>
                <CardDescription>
                  A secret message protected by a password. Only those who know the password can reveal it.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 hover:border-pink-500 dark:hover:border-pink-400 transition-all duration-300 hover:shadow-xl hover:shadow-pink-500/20">
              <CardHeader>
                <div className="h-12 w-12 bg-pink-100 dark:bg-pink-900/30 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-pink-600 dark:text-pink-400" />
                </div>
                <CardTitle>Plausible Deniability</CardTitle>
                <CardDescription>
                  Impossible to prove a hidden message exists. The encryption reveals only what you want.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </header>

      {/* How It Works Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-slate-900 dark:text-slate-100 mb-4">
            How It Works
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-400">
            Two-layer encryption for maximum privacy and deniability
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Encryption Flow */}
          <Card className="relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-2xl" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                Encryption
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">1</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Write two messages
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    A decoy message and an optional hidden message
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-purple-600 dark:text-purple-400">2</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Set a password
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Choose a strong password for the hidden message
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 bg-pink-100 dark:bg-pink-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-pink-600 dark:text-pink-400">3</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Send encrypted
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Both messages are encrypted in a single Nostr event
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Decryption Flow */}
          <Card className="relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-400/20 to-teal-400/20 rounded-full blur-2xl" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5 text-green-600 dark:text-green-400" />
                Decryption
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-green-600 dark:text-green-400">1</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Decrypt with keys
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Standard NIP-44 reveals the decoy message
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 bg-teal-100 dark:bg-teal-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-teal-600 dark:text-teal-400">2</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Enter password
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    If you have the password, reveal the hidden message
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 bg-cyan-100 dark:bg-cyan-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-cyan-600 dark:text-cyan-400">3</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Plausible deniability
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    No proof that a hidden message exists at all
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* App Section */}
      <section id="app" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        {!user ? (
          <Card className="border-dashed border-2">
            <CardContent className="py-16 text-center space-y-6">
              <Shield className="h-16 w-16 mx-auto text-muted-foreground" />
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                  Log in to start messaging
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  Connect with Nostr to send and receive encrypted messages
                </p>
              </div>
              <LoginArea className="inline-flex" />
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="send" className="space-y-8">
            <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto">
              <TabsTrigger value="send" className="gap-2">
                <MessageSquare className="h-4 w-4" />
                Send Message
              </TabsTrigger>
              <TabsTrigger value="inbox" className="gap-2">
                <Eye className="h-4 w-4" />
                Inbox
              </TabsTrigger>
            </TabsList>

            <TabsContent value="send" className="space-y-4">
              <BlockcryptMessageForm />
            </TabsContent>

            <TabsContent value="inbox" className="space-y-4">
              <BlockcryptMessageList />
            </TabsContent>
          </Tabs>
        )}
      </section>

      {/* Tech Stack Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-slate-900 dark:text-slate-100 mb-4">
            Built on Nostr
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-400">
            Powered by cutting-edge cryptography and the Nostr protocol
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <Badge className="w-fit mb-2">NIP-44</Badge>
              <CardTitle className="text-lg">Standard Encryption</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Compatible with existing Nostr clients using ECDH + XChaCha20
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Badge className="w-fit mb-2">Blockcrypt</Badge>
              <CardTitle className="text-lg">Multi-Slot Encryption</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Indistinguishable headers make it impossible to count encrypted messages
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Badge className="w-fit mb-2">Kind 2593</Badge>
              <CardTitle className="text-lg">Custom Event Type</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                A new Nostr event kind designed specifically for plausible deniability
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center border-t">
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-2 text-slate-600 dark:text-slate-400">
            <Zap className="h-4 w-4" />
            <span className="text-sm">
              Vibed with{' '}
              <a
                href="https://shakespeare.diy"
                className="underline hover:text-slate-900 dark:hover:text-slate-100"
                target="_blank"
                rel="noopener noreferrer"
              >
                Shakespeare
              </a>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-500">
            Open source • Privacy-focused • Censorship-resistant
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
