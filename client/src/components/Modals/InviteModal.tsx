import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Copy, X } from 'lucide-react';
import { useState } from 'react';
import { type User, type SessionParticipant } from '@shared/schema';

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: {
    roomCode: string;
    name: string;
  };
  participants: (SessionParticipant & { user: User })[];
  currentUser: User;
}

export default function InviteModal({
  isOpen,
  onClose,
  session,
  participants,
  currentUser,
}: InviteModalProps) {
  const [copySuccess, setCopySuccess] = useState<'code' | 'url' | null>(null);

  const shareUrl = `${window.location.origin}/room/${session.roomCode}`;

  const handleCopy = async (text: string, type: 'code' | 'url') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(type);
      setTimeout(() => setCopySuccess(null), 1000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const getInitials = (firstName: string | null, lastName: string | null, email: string | null) => {
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
    }
    if (firstName) {
      return firstName.charAt(0).toUpperCase();
    }
    if (email) {
      return email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const getDisplayName = (firstName: string | null, lastName: string | null, email: string | null) => {
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    if (firstName) {
      return firstName;
    }
    if (email) {
      return email.split('@')[0];
    }
    return 'User';
  };

  const handleRemoveUser = (userId: string) => {
    // TODO: Implement user removal
    console.log('Remove user:', userId);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-96" data-testid="invite-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            Invite Collaborators
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              data-testid="button-close-invite"
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium mb-2 block">Share Room Code</Label>
            <div className="flex space-x-2">
              <Input
                value={session.roomCode}
                readOnly
                className="flex-1 bg-muted"
                data-testid="input-room-code"
              />
              <Button
                onClick={() => handleCopy(session.roomCode, 'code')}
                data-testid="button-copy-code"
              >
                {copySuccess === 'code' ? 'Copied!' : 'Copy'}
              </Button>
            </div>
          </div>
          
          <div>
            <Label className="text-sm font-medium mb-2 block">Or share link</Label>
            <div className="flex space-x-2">
              <Input
                value={shareUrl}
                readOnly
                className="flex-1 bg-muted text-sm"
                data-testid="input-share-url"
              />
              <Button
                onClick={() => handleCopy(shareUrl, 'url')}
                data-testid="button-copy-url"
              >
                {copySuccess === 'url' ? 'Copied!' : 'Copy'}
              </Button>
            </div>
          </div>

          <div className="pt-2">
            <h4 className="text-sm font-medium mb-2">Current Collaborators</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {/* Current user */}
              <div className="flex items-center justify-between py-2" data-testid="participant-current">
                <div className="flex items-center space-x-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={currentUser.profileImageUrl || undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">
                      {getInitials(currentUser.firstName, currentUser.lastName, currentUser.email)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="text-sm font-medium">
                      {getDisplayName(currentUser.firstName, currentUser.lastName, currentUser.email)} (You)
                    </div>
                    <div className="text-xs text-muted-foreground">Owner</div>
                  </div>
                </div>
              </div>

              {/* Other participants */}
              {participants
                .filter(p => p.userId !== currentUser.id)
                .map((participant) => {
                  const colors = ['bg-green-500', 'bg-purple-500', 'bg-blue-500', 'bg-orange-500'];
                  const colorClass = colors[participant.userId.length % colors.length];
                  
                  return (
                    <div
                      key={participant.userId}
                      className="flex items-center justify-between py-2"
                      data-testid={`participant-${participant.userId}`}
                    >
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={participant.user.profileImageUrl || undefined} />
                          <AvatarFallback className={`${colorClass} text-white text-xs font-medium`}>
                            {getInitials(participant.user.firstName, participant.user.lastName, participant.user.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="text-sm font-medium">
                            {getDisplayName(participant.user.firstName, participant.user.lastName, participant.user.email)}
                          </div>
                          <div className="text-xs text-muted-foreground capitalize">
                            {participant.role}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-destructive hover:text-destructive"
                        onClick={() => handleRemoveUser(participant.userId)}
                        data-testid={`button-remove-${participant.userId}`}
                      >
                        Remove
                      </Button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
