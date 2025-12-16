/**
 * Blockcrypt Message List
 * 
 * Displays received blockcrypt messages with decryption controls
 */

import { useState } from 'react';
import { Lock, Unlock, Eye, EyeOff, Key, User } from 'lucide-react';
import type { NostrEvent } from '@nostrify/nostrify';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  useBlockcryptMessages,
  useDecryptBlockcryptMessage,
} from '@/hooks/useBlockcryptMessage';
import { useAuthor } from '@/hooks/useAuthor';
import { genUserName } from '@/lib/genUserName';

interface MessageItemProps {
  event: NostrEvent;
}

function MessageItem({ event }: MessageItemProps) {
  const author = useAuthor(event.pubkey);
  const decryptMessage = useDecryptBlockcryptMessage();
  
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [decrypted, setDecrypted] = useState<{
    decoy: string | null;
    hidden: string | null;
  } | null>(null);

  const displayName = author.data?.metadata?.name ?? genUserName(event.pubkey);
  const avatar = author.data?.metadata?.picture;

  const handleDecrypt = async (withPassword?: string) => {
    try {
      const result = await decryptMessage.mutateAsync({
        event,
        password: withPassword,
      });

      setDecrypted({
        decoy: result.decoyMessage,
        hidden: result.hiddenMessage,
      });
    } catch (error) {
      console.error('Failed to decrypt:', error);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {avatar ? (
              <img
                src={avatar}
                alt={displayName}
                className="h-10 w-10 rounded-full"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                <User className="h-5 w-5 text-muted-foreground" />
              </div>
            )}
            <div>
              <CardTitle className="text-base">{displayName}</CardTitle>
              <p className="text-xs text-muted-foreground">
                {new Date(event.created_at * 1000).toLocaleString()}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="gap-1">
            <Lock className="h-3 w-3" />
            Encrypted
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Decoy Message */}
        {!decrypted ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              This message is encrypted. Click to decrypt with your keys.
            </p>
            <Button
              onClick={() => handleDecrypt()}
              disabled={decryptMessage.isPending}
              variant="outline"
              className="w-full"
            >
              <Unlock className="mr-2 h-4 w-4" />
              Decrypt Decoy Message
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Decoy Message Display */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Eye className="h-4 w-4 text-blue-500" />
                Decoy Message (NIP-44)
              </div>
              {decrypted.decoy ? (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-md border border-blue-200 dark:border-blue-900">
                  <p className="text-sm whitespace-pre-wrap">{decrypted.decoy}</p>
                </div>
              ) : (
                <Alert>
                  <AlertDescription>
                    Failed to decrypt decoy message. You may not have permission to read this.
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Hidden Message Section */}
            <div className="space-y-2 pt-2 border-t">
              <div className="flex items-center gap-2 text-sm font-medium">
                <EyeOff className="h-4 w-4 text-purple-500" />
                Hidden Message (Password Protected)
              </div>
              
              {!decrypted.hidden ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter password to reveal hidden message..."
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleDecrypt(password);
                          }
                        }}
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
                    <Button
                      onClick={() => handleDecrypt(password)}
                      disabled={!password || decryptMessage.isPending}
                    >
                      <Key className="mr-2 h-4 w-4" />
                      Unlock
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    If no hidden message exists or password is wrong, nothing will be revealed
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-purple-50 dark:bg-purple-950/20 rounded-md border border-purple-200 dark:border-purple-900">
                  <p className="text-sm whitespace-pre-wrap">{decrypted.hidden}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function BlockcryptMessageList() {
  const messages = useBlockcryptMessages({ limit: 20 });

  if (messages.isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (messages.isError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Failed to load messages. Please try again.
        </AlertDescription>
      </Alert>
    );
  }

  if (!messages.data || messages.data.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center">
          <Lock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">
            No encrypted messages yet. When someone sends you a blockcrypt message, it will appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {messages.data.map((event) => (
        <MessageItem key={event.id} event={event} />
      ))}
    </div>
  );
}
