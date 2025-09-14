import { Button } from '@/components/ui/button';
import { Plus, Minus, Maximize2 } from 'lucide-react';

interface ZoomControlsProps {
  zoomLevel: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitToScreen: () => void;
}

export default function ZoomControls({
  zoomLevel,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitToScreen,
}: ZoomControlsProps) {
  return (
    <div className="fixed bottom-4 right-4 z-40">
      <div className="floating-panel rounded-lg p-2 flex flex-col space-y-1 bg-white/95 backdrop-blur border border-border shadow-lg">
        <Button
          variant="ghost"
          size="sm"
          onClick={onZoomIn}
          data-testid="button-zoom-in"
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onResetZoom}
          className="text-xs font-medium min-h-8"
          data-testid="button-reset-zoom"
        >
          <span data-testid="zoom-level">{Math.round(zoomLevel)}%</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onZoomOut}
          data-testid="button-zoom-out"
        >
          <Minus className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onFitToScreen}
          data-testid="button-fit-screen"
        >
          <Maximize2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
