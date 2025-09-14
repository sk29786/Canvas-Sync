import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserPlus, Copy, User } from 'lucide-react';
import { useState } from 'react';
import { type User, type SessionParticipant } from '@shared/schema';

interface AppHeaderProps {
  session: {
    roomCode: string;
    name: string;
  };
  user: User;
  participants: (SessionParticipant & { user: User })[];
  onInviteClick: () => void;
  onUserMenuClick: () => void;
}

export default function AppHeader({
  session,
  user,
  participants,
  onInviteClick,
  onUserMenuClick,
}: AppHeaderProps) {
  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(session.roomCode);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 1000);
    } catch (error) {
      console.error('Failed to copy room code:', error);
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

  const visibleParticipants = participants.slice(0, 3);
  const remainingCount = Math.max(0, participants.length - 3);

  return (
    <header className="h-14 bg-card border-b border-border flex items-center justify-between px-4 relative z-50">
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-semibold text-primary">CollabBoard</h1>
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <span>Room:</span>
          <code className="bg-muted px-2 py-1 rounded text-xs font-mono" data-testid="room-code">
            {session.roomCode}
          </code>
          <Button
            variant="ghost"
            size="sm"
            className="p-1 h-auto"
            onClick={handleCopyRoomCode}
            data-testid="button-copy-room"
          >
            <Copy className="h-3 w-3" />
          </Button>
          {copySuccess && (
            <span className="text-xs text-green-600">Copied!</span>
          )}
        </div>
      </div>
      
      <div className="flex items-center space-x-4">
        {/* Collaborator Avatars */}
        <div className="flex -space-x-2" data-testid="collaborator-avatars">
          {/* Current user avatar */}
          <Avatar className="h-8 w-8 border-2 border-background">
            <AvatarImage src={user.profileImageUrl || undefined} />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">
              {getInitials(user.firstName, user.lastName, user.email)}
            </AvatarFallback>
          </Avatar>
          
          {/* Other participants */}
          {visibleParticipants.map((participant) => {
            const colors = ['bg-green-500', 'bg-purple-500', 'bg-blue-500', 'bg-orange-500'];
            const colorClass = colors[participant.userId.length % colors.length];
            
            return (
              <Avatar
                key={participant.userId}
                className="h-8 w-8 border-2 border-background"
                data-testid={`avatar-${participant.userId}`}
              >
                <AvatarImage src={participant.user.profileImageUrl || undefined} />
                <AvatarFallback className={`${colorClass} text-white text-xs font-medium`}>
                  {getInitials(participant.user.firstName, participant.user.lastName, participant.user.email)}
                </AvatarFallback>
              </Avatar>
            );
          })}
          
          {remainingCount > 0 && (
            <Avatar className="h-8 w-8 border-2 border-background">
              <AvatarFallback className="bg-muted text-muted-foreground text-xs font-medium">
                +{remainingCount}
              </AvatarFallback>
            </Avatar>
          )}
        </div>
        
        <Button onClick={onInviteClick} data-testid="button-invite">
          <UserPlus className="h-4 w-4 mr-2" />
          Invite
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={onUserMenuClick}
          data-testid="button-user-menu"
        >
          <User className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}
