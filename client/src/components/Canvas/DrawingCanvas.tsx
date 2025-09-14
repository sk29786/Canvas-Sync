import { useCallback, useEffect, useState } from 'react';
import { useCanvas } from '@/hooks/useCanvas';
import { useWebSocket } from '@/hooks/useWebSocket';
import { apiRequest } from '@/lib/queryClient';
import { type DrawingObject, type InsertDrawingObject } from '@shared/schema';

interface DrawingCanvasProps {
  sessionId: string;
  userId: string;
  initialObjects: DrawingObject[];
}

interface UserCursor {
  userId: string;
  x: number;
  y: number;
  name: string;
  color: string;
}

export default function DrawingCanvas({ sessionId, userId, initialObjects }: DrawingCanvasProps) {
  const [cursors, setCursors] = useState<UserCursor[]>([]);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const handleObjectCreate = useCallback(async (object: InsertDrawingObject) => {
    try {
      await apiRequest('POST', `/api/sessions/${sessionId}/objects`, object);
    } catch (error) {
      console.error('Failed to create object:', error);
    }
  }, [sessionId]);

  const handleObjectUpdate = useCallback(async (objectId: string, changes: Partial<DrawingObject>) => {
    try {
      await apiRequest('PUT', `/api/objects/${objectId}`, changes);
    } catch (error) {
      console.error('Failed to update object:', error);
    }
  }, []);

  const handleObjectDelete = useCallback(async (objectId: string) => {
    try {
      await apiRequest('DELETE', `/api/objects/${objectId}`);
    } catch (error) {
      console.error('Failed to delete object:', error);
    }
  }, []);

  const handleWebSocketMessage = useCallback((message: any) => {
    switch (message.type) {
      case 'draw_start':
      case 'draw_update':
      case 'draw_end':
        // Handle real-time drawing updates from other users
        // Update local objects state based on the message
        break;
    }
  }, []);

  const handleCursorUpdate = useCallback((userId: string, x: number, y: number) => {
    setCursors(prev => {
      const updated = prev.filter(c => c.userId !== userId);
      const colors = ['#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#3B82F6'];
      const color = colors[userId.length % colors.length];
      
      return [
        ...updated,
        {
          userId,
          x,
          y,
          name: `User ${userId.slice(-4)}`,
          color,
        }
      ];
    });
  }, []);

  const handleUserLeft = useCallback((userId: string) => {
    setCursors(prev => prev.filter(c => c.userId !== userId));
  }, []);

  const { sendCursorMove } = useWebSocket({
    sessionId,
    userId,
    onMessage: handleWebSocketMessage,
    onCursorUpdate: handleCursorUpdate,
    onUserLeft: handleUserLeft,
  });

  const {
    canvasRef,
    currentTool,
    setCurrentTool,
    strokeColor,
    setStrokeColor,
    strokeWidth,
    setStrokeWidth,
    objects,
    setObjects,
    selectedObjectId,
    isDrawing,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    deleteSelectedObject,
  } = useCanvas({
    sessionId,
    onObjectCreate: handleObjectCreate,
    onObjectUpdate: handleObjectUpdate,
    onObjectDelete: handleObjectDelete,
  });

  // Initialize objects
  useEffect(() => {
    setObjects(initialObjects);
  }, [initialObjects, setObjects]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setMousePosition({ x, y });
    sendCursorMove(x, y);
    
    handleMouseMove(e);
  }, [handleMouseMove, sendCursorMove]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Delete' && selectedObjectId) {
      deleteSelectedObject();
    }
  }, [selectedObjectId, deleteSelectedObject]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Canvas */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full canvas-grid bg-background ${
          currentTool === 'select' ? 'cursor-default' : 'cursor-crosshair'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleMouseUp}
        data-testid="drawing-canvas"
      />

      {/* User cursors */}
      {cursors.map((cursor) => (
        <div
          key={cursor.userId}
          className="user-cursor absolute pointer-events-none z-50 transition-all duration-100 ease-out"
          style={{
            left: cursor.x,
            top: cursor.y,
            transform: 'translate(-2px, -2px)',
          }}
          data-testid={`cursor-${cursor.userId}`}
        >
          <div
            className="w-4 h-4 rounded-full border-2 border-white shadow-lg"
            style={{ backgroundColor: cursor.color }}
          />
          <div
            className="text-white text-xs px-2 py-1 rounded mt-1 shadow-lg whitespace-nowrap"
            style={{ backgroundColor: cursor.color }}
          >
            {cursor.name}
          </div>
        </div>
      ))}

      {/* Status overlay */}
      <div className="absolute bottom-0 left-0 right-0 h-8 bg-card/95 backdrop-blur border-t border-border flex items-center justify-between px-4 text-xs text-muted-foreground">
        <div className="flex space-x-4">
          <span>Objects: <span data-testid="object-count">{objects.length}</span></span>
          <span>Users: <span data-testid="user-count">{cursors.length + 1}</span></span>
          <span className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>Connected</span>
          </span>
        </div>
        <div className="flex space-x-4">
          <span>
            Mouse: <span data-testid="mouse-position">x: {Math.round(mousePosition.x)}, y: {Math.round(mousePosition.y)}</span>
          </span>
          <span>Tool: <span data-testid="current-tool">{currentTool}</span></span>
        </div>
      </div>
    </div>
  );
}
