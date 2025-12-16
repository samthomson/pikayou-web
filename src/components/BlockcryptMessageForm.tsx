/**
 * Blockcrypt Message Form
 *
 * UI for composing and sending blockcrypt-encrypted messages with:
 * - Decoy message (always visible via NIP-44)
 * - Hidden message (requires password)
 */

import { useState } from 'react';
import { Lock, Eye, EyeOff, Send, Shield, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/useToast';
import { useSendBlockcryptMessage } from '@/hooks/useBlockcryptMessage';
import { useCurrentUser } from '@/hooks/useCurrentUser';

export function BlockcryptMessageForm() {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const sendMessage = useSendBlockcryptMessage();

  const [recipientPubkey, setRecipientPubkey] = useState('');
  const [decoyMessage, setDecoyMessage] = useState('');
  const [hiddenMessage, setHiddenMessage] = useState('');
  const [password, setPassword] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: 'Not logged in',
        description: 'Please log in to send messages',
        variant: 'destructive',
      });
      return;
    }

    if (!recipientPubkey) {
      toast({
        title: 'Missing recipient',
        description: 'Please enter a recipient public key',
        variant: 'destructive',
      });
      return;
    }

    if (!decoyMessage) {
      toast({
        title: 'Missing decoy message',
        description: 'Please enter a decoy message',
        variant: 'destructive',
      });
      return;
    }

    if (showHidden && (!hiddenMessage || !password)) {
      toast({
        title: 'Missing hidden message or password',
        description: 'Please enter both a hidden message and password',
        variant: 'destructive',
      });
      return;
    }

    try {
      await sendMessage.mutateAsync({
        recipientPubkey,
        decoyMessage,
        hiddenMessage: showHidden ? hiddenMessage : undefined,
        password: showHidden ? password : undefined,
      });

      toast({
        title: 'Message sent!',
        description: showHidden
          ? 'Both decoy and hidden messages were encrypted and sent'
          : 'Decoy message was encrypted and sent',
      });

      // Reset form
      setRecipientPubkey('');
      setDecoyMessage('');
      setHiddenMessage('');
      setPassword('');
      setShowHidden(false);
    } catch (error) {
      toast({
        title: 'Failed to send message',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    }
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6 text-primary" />
          <CardTitle>Send Encrypted Message</CardTitle>
        </div>
        <CardDescription>
          Create a message with plausible deniability. The decoy message can be read by
          anyone with the Nostr keys, while the hidden message requires a separate password.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Recipient */}
          <div className="space-y-2">
            <Label htmlFor="recipient">Recipient Public Key</Label>
            <Input
              id="recipient"
              placeholder="npub1... or hex pubkey"
              value={recipientPubkey}
              onChange={(e) => setRecipientPubkey(e.target.value)}
              disabled={sendMessage.isPending}
            />
          </div>

          {/* Decoy Message */}
          <div className="space-y-2">
            <Label htmlFor="decoy" className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Decoy Message (Slot 0 - No Password)
            </Label>
            <Textarea
              id="decoy"
              placeholder="This message will be visible to anyone who decrypts the NIP-44 outer layer (no password required)..."
              value={decoyMessage}
              onChange={(e) => setDecoyMessage(e.target.value)}
              disabled={sendMessage.isPending}
              rows={3}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">
              NIP-44 outer layer → Blockcrypt slot 0 (empty password) → Always visible to recipient
            </p>
          </div>

          {/* Hidden Message Toggle */}
          <div className="flex items-center space-x-2">
            <Switch
              id="hidden-mode"
              checked={showHidden}
              onCheckedChange={setShowHidden}
              disabled={sendMessage.isPending}
            />
            <Label htmlFor="hidden-mode" className="flex items-center gap-2 cursor-pointer">
              <Lock className="h-4 w-4" />
              Add Hidden Message (Plausible Deniability)
            </Label>
          </div>

          {/* Hidden Message Section */}
          {showHidden && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  The hidden message will only be accessible with the password. Share the
                  password separately through a secure channel.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="hidden" className="flex items-center gap-2">
                  <EyeOff className="h-4 w-4" />
                  Hidden Message (Slot 1 - Password Protected)
                </Label>
                <Textarea
                  id="hidden"
                  placeholder="This message will only be visible to those who know the password..."
                  value={hiddenMessage}
                  onChange={(e) => setHiddenMessage(e.target.value)}
                  disabled={sendMessage.isPending}
                  rows={3}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  This goes in slot 1+ and requires the password to decrypt
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter a strong password..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={sendMessage.isPending}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Use a strong password and share it out-of-band (not on Nostr)
                </p>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={sendMessage.isPending || !user}
            className="w-full"
            size="lg"
          >
            {sendMessage.isPending ? (
              'Sending...'
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Send Encrypted Message
              </>
            )}
          </Button>

          {!user && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                You must be logged in to send messages
              </AlertDescription>
            </Alert>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
