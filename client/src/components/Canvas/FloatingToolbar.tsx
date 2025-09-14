import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  MousePointer2, 
  Pen, 
  Square, 
  Circle, 
  Minus, 
  Type, 
  Palette, 
  Undo, 
  Redo 
} from 'lucide-react';

export type DrawingTool = 'select' | 'pen' | 'rectangle' | 'circle' | 'line' | 'text';

interface FloatingToolbarProps {
  currentTool: DrawingTool;
  onToolChange: (tool: DrawingTool) => void;
  strokeColor: string;
  onColorChange: (color: string) => void;
  strokeWidth: number;
  onStrokeWidthChange: (width: number) => void;
  onUndo: () => void;
  onRedo: () => void;
}

const colors = [
  '#000000', '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6'
];

export default function FloatingToolbar({
  currentTool,
  onToolChange,
  strokeColor,
  onColorChange,
  strokeWidth,
  onStrokeWidthChange,
  onUndo,
  onRedo,
}: FloatingToolbarProps) {
  return (
    <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-40">
      <div className="floating-panel rounded-lg p-2 flex items-center space-x-1 bg-white/95 backdrop-blur border border-border shadow-lg">
        {/* Tool Selection */}
        <div className="flex items-center space-x-1 mr-3 border-r border-border pr-3">
          <Button
            variant={currentTool === 'select' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onToolChange('select')}
            data-testid="tool-select"
          >
            <MousePointer2 className="h-4 w-4" />
          </Button>
          <Button
            variant={currentTool === 'pen' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onToolChange('pen')}
            data-testid="tool-pen"
          >
            <Pen className="h-4 w-4" />
          </Button>
          <Button
            variant={currentTool === 'rectangle' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onToolChange('rectangle')}
            data-testid="tool-rectangle"
          >
            <Square className="h-4 w-4" />
          </Button>
          <Button
            variant={currentTool === 'circle' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onToolChange('circle')}
            data-testid="tool-circle"
          >
            <Circle className="h-4 w-4" />
          </Button>
          <Button
            variant={currentTool === 'line' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onToolChange('line')}
            data-testid="tool-line"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <Button
            variant={currentTool === 'text' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onToolChange('text')}
            data-testid="tool-text"
          >
            <Type className="h-4 w-4" />
          </Button>
        </div>

        {/* Color Picker */}
        <div className="flex items-center space-x-2 mr-3 border-r border-border pr-3">
          <div className="flex space-x-1">
            {colors.map((color) => (
              <button
                key={color}
                className={`color-picker-option ${strokeColor === color ? 'selected' : ''}`}
                style={{ backgroundColor: color }}
                onClick={() => onColorChange(color)}
                data-testid={`color-${color}`}
              />
            ))}
          </div>
          <Button variant="ghost" size="sm" data-testid="color-picker">
            <Palette className="h-4 w-4" />
          </Button>
        </div>

        {/* Stroke Width */}
        <div className="flex items-center space-x-2 mr-3 border-r border-border pr-3">
          <label className="text-xs text-muted-foreground">Width:</label>
          <input
            type="range"
            min="1"
            max="20"
            value={strokeWidth}
            onChange={(e) => onStrokeWidthChange(parseInt(e.target.value))}
            className="w-16 h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            data-testid="stroke-width-slider"
          />
          <span className="text-xs text-muted-foreground w-6" data-testid="stroke-width-display">
            {strokeWidth}px
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onUndo}
            title="Undo"
            data-testid="button-undo"
          >
            <Undo className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRedo}
            title="Redo"
            data-testid="button-redo"
          >
            <Redo className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
