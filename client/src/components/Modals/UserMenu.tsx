import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { User, Settings, History, LogOut } from 'lucide-react';
import { type User as UserType } from '@shared/schema';

interface UserMenuProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserType;
}

export default function UserMenu({ isOpen, onClose, user }: UserMenuProps) {
  if (!isOpen) return null;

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

  const handleLogout = () => {
    window.location.href = '/api/logout';
  };

  const handleProfile = () => {
    // TODO: Implement profile page
    console.log('View profile');
    onClose();
  };

  const handleSettings = () => {
    // TODO: Implement settings page
    console.log('View settings');
    onClose();
  };

  const handleHistory = () => {
    // TODO: Implement session history page
    console.log('View history');
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-40" 
        onClick={onClose}
      />
      
      {/* Menu */}
      <Card className="fixed top-14 right-4 w-48 z-50 shadow-xl" data-testid="user-menu">
        <CardContent className="p-2">
          <div className="px-3 py-2 border-b border-border mb-2">
            <div className="font-medium text-sm" data-testid="user-name">
              {getDisplayName(user.firstName, user.lastName, user.email)}
            </div>
            <div className="text-xs text-muted-foreground" data-testid="user-email">
              {user.email || 'No email'}
            </div>
          </div>
          
          <div className="space-y-1">
            <Button
              variant="ghost"
              className="w-full justify-start text-sm"
              onClick={handleProfile}
              data-testid="button-profile"
            >
              <User className="h-4 w-4 mr-2" />
              Profile
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start text-sm"
              onClick={handleSettings}
              data-testid="button-settings"
            >
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start text-sm"
              onClick={handleHistory}
              data-testid="button-history"
            >
              <History className="h-4 w-4 mr-2" />
              Session History
            </Button>
            
            <div className="border-t border-border my-2" />
            
            <Button
              variant="ghost"
              className="w-full justify-start text-sm text-destructive hover:text-destructive"
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
