import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest } from '@/lib/queryClient';

import AppHeader from '@/components/Header/AppHeader';
import Sidebar from '@/components/Sidebar/Sidebar';
import DrawingCanvas from '@/components/Canvas/DrawingCanvas';
import FloatingToolbar from '@/components/Canvas/FloatingToolbar';
import ZoomControls from '@/components/Canvas/ZoomControls';
import InviteModal from '@/components/Modals/InviteModal';
import UserMenu from '@/components/Modals/UserMenu';

import { type DrawingTool } from '@/components/Canvas/FloatingToolbar';
import { type WhiteboardSession, type SessionParticipant, type DrawingObject, type User } from '@shared/schema';

interface WhiteboardPageProps {
  roomCode: string;
}

interface SessionData {
  session: WhiteboardSession;
  participants: (SessionParticipant & { user: User })[];
  objects: DrawingObject[];
}

export default function Whiteboard({ roomCode }: WhiteboardPageProps) {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // UI State
  const [currentTool, setCurrentTool] = useState<DrawingTool>('select');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You need to sign in to access this whiteboard.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, toast]);

  // Fetch session data
  const { 
    data: sessionData, 
    isLoading: sessionLoading, 
    error: sessionError 
  } = useQuery<SessionData>({
    queryKey: ['/api/sessions/room', roomCode],
    enabled: !!user && !!roomCode,
    retry: (failureCount, error) => {
      if (isUnauthorizedError(error as Error)) {
        return false;
      }
      return failureCount < 3;
    },
  });

  // Handle session error
  useEffect(() => {
    if (sessionError) {
      if (isUnauthorizedError(sessionError as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }

      toast({
        title: "Error",
        description: "Failed to load whiteboard session. Please try again.",
        variant: "destructive",
      });
    }
  }, [sessionError, toast]);

  // Create new session mutation (if session doesn't exist)
  const createSessionMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/sessions', {
        name: `Room ${roomCode}`,
        roomCode,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/sessions/room', roomCode] });
      toast({
        title: "Success",
        description: "Created new whiteboard session!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      
      toast({
        title: "Error",
        description: "Failed to create session. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Loading states
  if (authLoading || sessionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading whiteboard...</p>
        </div>
      </div>
    );
  }

  if (!user || !sessionData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Session not found.</p>
          <button
            onClick={() => createSessionMutation.mutate()}
            disabled={createSessionMutation.isPending}
            className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50"
            data-testid="button-create-session"
          >
            {createSessionMutation.isPending ? 'Creating...' : 'Create New Session'}
          </button>
        </div>
      </div>
    );
  }

  const { session, participants, objects } = sessionData;

  // Tool handlers
  const handleUndo = () => {
    // TODO: Implement undo functionality
    console.log('Undo');
  };

  const handleRedo = () => {
    // TODO: Implement redo functionality
    console.log('Redo');
  };

  // Zoom handlers
  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 25, 300));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 25, 25));
  };

  const handleResetZoom = () => {
    setZoomLevel(100);
  };

  const handleFitToScreen = () => {
    // TODO: Implement fit to screen
    setZoomLevel(100);
  };

  // Sidebar handlers
  const handleExportBoard = () => {
    // TODO: Implement export functionality
    toast({
      title: "Export",
      description: "Export functionality coming soon!",
    });
  };

  const handleClearBoard = () => {
    // TODO: Implement clear board functionality
    toast({
      title: "Clear Board",
      description: "Clear board functionality coming soon!",
    });
  };

  const handleSaveSession = () => {
    // TODO: Implement save functionality
    toast({
      title: "Save Session",
      description: "Session is automatically saved!",
    });
  };

  const sessionInfo = {
    roomCode: session.roomCode,
    createdAt: session.createdAt!.toISOString(),
    userCount: participants.length + 1, // +1 for current user
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Header */}
      <AppHeader
        session={{ roomCode: session.roomCode, name: session.name }}
        user={user}
        participants={participants}
        onInviteClick={() => setIsInviteModalOpen(true)}
        onUserMenuClick={() => setIsUserMenuOpen(true)}
      />

      {/* Main workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          session={sessionInfo}
          objects={objects}
          selectedObjectId={selectedObjectId}
          onObjectSelect={setSelectedObjectId}
          onExportBoard={handleExportBoard}
          onClearBoard={handleClearBoard}
          onSaveSession={handleSaveSession}
        />

        {/* Canvas area */}
        <div className="flex-1 relative overflow-hidden">
          {/* Floating Toolbar */}
          <FloatingToolbar
            currentTool={currentTool}
            onToolChange={setCurrentTool}
            strokeColor={strokeColor}
            onColorChange={setStrokeColor}
            strokeWidth={strokeWidth}
            onStrokeWidthChange={setStrokeWidth}
            onUndo={handleUndo}
            onRedo={handleRedo}
          />

          {/* Drawing Canvas */}
          <DrawingCanvas
            sessionId={session.id}
            userId={user.id}
            initialObjects={objects}
          />

          {/* Zoom Controls */}
          <ZoomControls
            zoomLevel={zoomLevel}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onResetZoom={handleResetZoom}
            onFitToScreen={handleFitToScreen}
          />
        </div>
      </div>

      {/* Modals */}
      <InviteModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        session={{ roomCode: session.roomCode, name: session.name }}
        participants={participants}
        currentUser={user}
      />

      <UserMenu
        isOpen={isUserMenuOpen}
        onClose={() => setIsUserMenuOpen(false)}
        user={user}
      />
    </div>
  );
}
