import { Button } from '@/components/ui/button';
import { Download, Trash2, Save, Eye, Lock } from 'lucide-react';
import { type DrawingObject } from '@shared/schema';

interface SidebarProps {
  session: {
    roomCode: string;
    createdAt: string;
    userCount: number;
  };
  objects: DrawingObject[];
  selectedObjectId: string | null;
  onObjectSelect: (objectId: string) => void;
  onExportBoard: () => void;
  onClearBoard: () => void;
  onSaveSession: () => void;
}

export default function Sidebar({
  session,
  objects,
  selectedObjectId,
  onObjectSelect,
  onExportBoard,
  onClearBoard,
  onSaveSession,
}: SidebarProps) {
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 1) {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return `${diffMins} min ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hours ago`;
    } else {
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays} days ago`;
    }
  };

  const getObjectLabel = (obj: DrawingObject, index: number) => {
    switch (obj.type) {
      case 'rectangle':
        return `Rectangle ${index + 1}`;
      case 'circle':
        return `Circle ${index + 1}`;
      case 'line':
        return `Line ${index + 1}`;
      case 'pen':
        return `Drawing ${index + 1}`;
      case 'text':
        return obj.data?.text || `Text ${index + 1}`;
      default:
        return `Object ${index + 1}`;
    }
  };

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col">
      {/* Session Info */}
      <div className="p-4 border-b border-border">
        <h3 className="font-medium mb-2">Session Info</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Created:</span>
            <span data-testid="session-created">
              {formatTime(session.createdAt)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Users:</span>
            <span data-testid="session-users">
              {session.userCount} online
            </span>
          </div>
        </div>
      </div>

      {/* Layers Panel */}
      <div className="p-4 border-b border-border flex-1 min-h-0 overflow-y-auto">
        <h3 className="font-medium mb-3">Layers</h3>
        <div className="space-y-2">
          {objects.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">
              No objects yet. Start drawing!
            </div>
          ) : (
            objects
              .slice()
              .reverse()
              .map((obj, index) => (
                <div
                  key={obj.id}
                  className={`flex items-center space-x-2 p-2 rounded hover:bg-accent cursor-pointer ${
                    selectedObjectId === obj.id ? 'bg-accent' : ''
                  }`}
                  onClick={() => onObjectSelect(obj.id)}
                  data-testid={`layer-${obj.id}`}
                >
                  <Eye className="h-3 w-3 text-muted-foreground" />
                  <span className="flex-1 text-sm">
                    {getObjectLabel(obj, objects.length - index - 1)}
                  </span>
                  <Lock className="h-3 w-3 text-muted-foreground opacity-0" />
                </div>
              ))
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-4">
        <h3 className="font-medium mb-3">Quick Actions</h3>
        <div className="space-y-2">
          <Button
            variant="ghost"
            className="w-full justify-start text-sm"
            onClick={onExportBoard}
            data-testid="button-export"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Board
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start text-sm"
            onClick={onClearBoard}
            data-testid="button-clear"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Clear Board
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start text-sm"
            onClick={onSaveSession}
            data-testid="button-save"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Session
          </Button>
        </div>
      </div>
    </div>
  );
}
