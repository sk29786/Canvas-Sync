import { useCallback, useRef, useEffect, useState } from 'react';
import { type DrawingObject, type InsertDrawingObject } from '@shared/schema';

export type DrawingTool = 'select' | 'pen' | 'rectangle' | 'circle' | 'line' | 'text';

interface UseCanvasProps {
  sessionId: string;
  onObjectCreate?: (object: InsertDrawingObject) => void;
  onObjectUpdate?: (objectId: string, changes: Partial<DrawingObject>) => void;
  onObjectDelete?: (objectId: string) => void;
}

export function useCanvas({
  sessionId,
  onObjectCreate,
  onObjectUpdate,
  onObjectDelete,
}: UseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentTool, setCurrentTool] = useState<DrawingTool>('select');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [objects, setObjects] = useState<DrawingObject[]>([]);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  
  // Drawing state
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
  const [currentObjectId, setCurrentObjectId] = useState<string | null>(null);
  const [penPath, setPenPath] = useState<{ x: number; y: number }[]>([]);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * devicePixelRatio;
    canvas.height = rect.height * devicePixelRatio;
    
    context.scale(devicePixelRatio, devicePixelRatio);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    
    contextRef.current = context;
    
    // Clear canvas
    context.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  // Redraw all objects
  const redrawCanvas = useCallback(() => {
    const context = contextRef.current;
    if (!context || !canvasRef.current) return;

    // Clear canvas
    context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    // Draw all objects
    objects.forEach((obj) => {
      drawObject(context, obj);
    });
  }, [objects]);

  const drawObject = (context: CanvasRenderingContext2D, obj: DrawingObject) => {
    context.strokeStyle = obj.strokeColor;
    context.lineWidth = obj.strokeWidth;
    context.fillStyle = obj.fillColor || 'transparent';

    switch (obj.type) {
      case 'rectangle':
        if (obj.width && obj.height) {
          context.strokeRect(obj.x, obj.y, obj.width, obj.height);
          if (obj.fillColor) {
            context.fillRect(obj.x, obj.y, obj.width, obj.height);
          }
        }
        break;
      
      case 'circle':
        if (obj.width && obj.height) {
          const centerX = obj.x + obj.width / 2;
          const centerY = obj.y + obj.height / 2;
          const radius = Math.min(obj.width, obj.height) / 2;
          
          context.beginPath();
          context.arc(centerX, centerY, radius, 0, 2 * Math.PI);
          context.stroke();
          if (obj.fillColor) {
            context.fill();
          }
        }
        break;
      
      case 'line':
        if (obj.width !== undefined && obj.height !== undefined) {
          context.beginPath();
          context.moveTo(obj.x, obj.y);
          context.lineTo(obj.x + obj.width, obj.y + obj.height);
          context.stroke();
        }
        break;
      
      case 'pen':
        if (obj.data?.path) {
          const path = obj.data.path as { x: number; y: number }[];
          if (path.length > 1) {
            context.beginPath();
            context.moveTo(path[0].x, path[0].y);
            path.slice(1).forEach(point => {
              context.lineTo(point.x, point.y);
            });
            context.stroke();
          }
        }
        break;
      
      case 'text':
        if (obj.data?.text) {
          context.font = `${obj.data.fontSize || 16}px ${obj.data.fontFamily || 'Arial'}`;
          context.fillStyle = obj.strokeColor;
          context.fillText(obj.data.text as string, obj.x, obj.y);
        }
        break;
    }

    // Draw selection outline if selected
    if (selectedObjectId === obj.id) {
      context.strokeStyle = '#007bff';
      context.lineWidth = 1;
      context.setLineDash([5, 5]);
      
      const bounds = getObjectBounds(obj);
      context.strokeRect(bounds.x - 5, bounds.y - 5, bounds.width + 10, bounds.height + 10);
      context.setLineDash([]);
    }
  };

  const getObjectBounds = (obj: DrawingObject) => {
    switch (obj.type) {
      case 'text':
        return {
          x: obj.x,
          y: obj.y - (obj.data?.fontSize || 16),
          width: (obj.data?.text as string || '').length * (obj.data?.fontSize || 16) * 0.6,
          height: obj.data?.fontSize || 16,
        };
      default:
        return {
          x: obj.x,
          y: obj.y,
          width: obj.width || 0,
          height: obj.height || 0,
        };
    }
  };

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const generateObjectId = () => {
    return `obj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getMousePos(e);
    setIsDrawing(true);
    setStartPos(pos);

    if (currentTool === 'select') {
      // Find clicked object
      const clickedObject = objects
        .slice()
        .reverse()
        .find(obj => {
          const bounds = getObjectBounds(obj);
          return pos.x >= bounds.x && pos.x <= bounds.x + bounds.width &&
                 pos.y >= bounds.y && pos.y <= bounds.y + bounds.height;
        });
      
      setSelectedObjectId(clickedObject?.id || null);
    } else if (currentTool === 'pen') {
      const objectId = generateObjectId();
      setCurrentObjectId(objectId);
      setPenPath([pos]);
    } else {
      const objectId = generateObjectId();
      setCurrentObjectId(objectId);
    }
  }, [currentTool, objects]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getMousePos(e);

    if (!isDrawing || !startPos) return;

    if (currentTool === 'pen' && currentObjectId) {
      setPenPath(prev => [...prev, pos]);
      
      // Create pen object with current path
      const penObject: InsertDrawingObject = {
        sessionId,
        createdBy: '', // Will be set by the server
        type: 'pen',
        x: Math.min(...penPath.map(p => p.x)),
        y: Math.min(...penPath.map(p => p.y)),
        strokeColor,
        strokeWidth,
        data: { path: [...penPath, pos] },
        zIndex: objects.length,
      };

      onObjectUpdate?.(currentObjectId, penObject);
    } else if (['rectangle', 'circle', 'line'].includes(currentTool) && currentObjectId) {
      const width = pos.x - startPos.x;
      const height = pos.y - startPos.y;

      const objectData: InsertDrawingObject = {
        sessionId,
        createdBy: '', // Will be set by the server
        type: currentTool as 'rectangle' | 'circle' | 'line',
        x: Math.min(startPos.x, pos.x),
        y: Math.min(startPos.y, pos.y),
        width: Math.abs(width),
        height: Math.abs(height),
        strokeColor,
        strokeWidth,
        zIndex: objects.length,
      };

      onObjectUpdate?.(currentObjectId, objectData);
    }
  }, [isDrawing, startPos, currentTool, currentObjectId, penPath, sessionId, strokeColor, strokeWidth, objects.length, onObjectUpdate]);

  const handleMouseUp = useCallback(() => {
    if (!isDrawing || !startPos || !currentObjectId) {
      setIsDrawing(false);
      return;
    }

    if (currentTool === 'pen') {
      const penObject: InsertDrawingObject = {
        sessionId,
        createdBy: '', // Will be set by the server
        type: 'pen',
        x: Math.min(...penPath.map(p => p.x)),
        y: Math.min(...penPath.map(p => p.y)),
        strokeColor,
        strokeWidth,
        data: { path: penPath },
        zIndex: objects.length,
      };

      onObjectCreate?.(penObject);
    }

    setIsDrawing(false);
    setStartPos(null);
    setCurrentObjectId(null);
    setPenPath([]);
  }, [isDrawing, startPos, currentObjectId, currentTool, penPath, sessionId, strokeColor, strokeWidth, objects.length, onObjectCreate]);

  const deleteSelectedObject = useCallback(() => {
    if (selectedObjectId) {
      onObjectDelete?.(selectedObjectId);
      setSelectedObjectId(null);
    }
  }, [selectedObjectId, onObjectDelete]);

  // Redraw canvas when objects change
  useEffect(() => {
    redrawCanvas();
  }, [objects, selectedObjectId, redrawCanvas]);

  return {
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
    redrawCanvas,
  };
}
