import { useRef, useState, useEffect } from 'react';
import { Task } from '../App';
import { Check, X, Trash2 } from 'lucide-react';

interface TimelineTaskProps {
  task: Task;
  currentTime: Date;
  dayStartMinutes: number;
  dayEndMinutes: number;
  onMove: (id: string, newStartTime: number) => void;
  onResize: (id: string, newDuration: number) => void;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onDelete: (id: string) => void;
}

export function TimelineTask({ task, currentTime, dayStartMinutes, dayEndMinutes, onMove, onResize, onUpdate, onDelete }: TimelineTaskProps) {
  const taskRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isLeftResizing, setIsLeftResizing] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, startTime: 0 });
  const [resizeStart, setResizeStart] = useState({ x: 0, duration: 0 });
  const [leftResizeStart, setLeftResizeStart] = useState({ x: 0, startTime: 0, duration: 0 });

  const totalMinutes = dayEndMinutes - dayStartMinutes;
  const minutesFromStart = (task.scheduledStart || 0) - dayStartMinutes;
  const leftPosition = (minutesFromStart / totalMinutes) * 100;
  const width = (task.duration / totalMinutes) * 100;

  // Determine overdue / completed state for coloring
  const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
  const scheduledStart = task.scheduledStart ?? null;
  const scheduledEnd = scheduledStart !== null ? scheduledStart + task.duration : null;
  const isOverdue = scheduledEnd !== null && nowMinutes > scheduledEnd && !task.completed;

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const period = hours < 12 ? 'AM' : 'PM';
    const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    return `${displayHours}:${mins.toString().padStart(2, '0')} ${period}`;
  };

  const formatDuration = (minutes: number) => {
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      if (mins === 0) {
        return `${hours} hr${hours !== 1 ? 's' : ''}`;
      }
      return `${hours} hr${hours !== 1 ? 's' : ''} ${mins} min`;
    }
    return `${minutes} min`;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).classList.contains('resize-handle')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, startTime: task.scheduledStart || 0 });
    e.preventDefault();
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    setIsResizing(true);
    setResizeStart({ x: e.clientX, duration: task.duration });
    e.preventDefault();
    e.stopPropagation();
  };

  const handleLeftResizeStart = (e: React.MouseEvent) => {
    setIsLeftResizing(true);
    setLeftResizeStart({ x: e.clientX, startTime: task.scheduledStart || 0, duration: task.duration });
    e.preventDefault();
    e.stopPropagation();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const currentStart = task.scheduledStart || 0;
      const step = e.shiftKey ? 60 : 15; // 1 hour if Shift, else 15 min
      const direction = e.key === 'ArrowLeft' ? -1 : 1;
      const newStart = Math.max(dayStartMinutes, Math.min(dayEndMinutes - task.duration, currentStart + (step * direction)));
      onMove(task.id, newStart);
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && taskRef.current) {
        const parent = taskRef.current.parentElement;
        if (!parent) return;
        
        const deltaX = e.clientX - dragStart.x;
        const parentWidth = parent.offsetWidth;
        const deltaMinutes = Math.round((deltaX / parentWidth) * totalMinutes);
        const newStartTime = Math.max(dayStartMinutes, Math.min(dayEndMinutes - task.duration, dragStart.startTime + deltaMinutes));
        onMove(task.id, newStartTime);
      } else if (isResizing && taskRef.current) {
        const parent = taskRef.current.parentElement;
        if (!parent) return;
        const deltaX = e.clientX - resizeStart.x;
        const parentWidth = parent.offsetWidth;
        let deltaMinutes = Math.round((deltaX / parentWidth) * totalMinutes);
        // Snap to 15-minute increments
        deltaMinutes = Math.round(deltaMinutes / 15) * 15;
        const newDuration = Math.max(15, Math.min(dayEndMinutes - (task.scheduledStart || 0), resizeStart.duration + deltaMinutes));
        onResize(task.id, newDuration);
      } else if (isLeftResizing && taskRef.current) {
        const parent = taskRef.current.parentElement;
        if (!parent) return;

        const deltaX = e.clientX - leftResizeStart.x;
        const parentWidth = parent.offsetWidth;
        let deltaMinutes = Math.round((deltaX / parentWidth) * totalMinutes);
        // Snap to 15-minute increments
        deltaMinutes = Math.round(deltaMinutes / 15) * 15;

        const origStart = leftResizeStart.startTime;
        const origDuration = leftResizeStart.duration;

        // When moving left handle right (positive delta), start increases and duration decreases
        let newStart = Math.max(dayStartMinutes, Math.min(origStart + deltaMinutes, origStart + origDuration - 15));
        let newDuration = Math.max(15, origDuration - (newStart - origStart));

        // Clamp within day
        if (newStart + newDuration > dayEndMinutes) {
          newDuration = dayEndMinutes - newStart;
        }

        // Apply updates
        onMove(task.id, newStart);
        onResize(task.id, newDuration);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setIsLeftResizing(false);
    };

    if (isDragging || isResizing || isLeftResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, isLeftResizing, dragStart, resizeStart, leftResizeStart, task, onMove, onResize, totalMinutes, dayStartMinutes, dayEndMinutes]);

  const baseClasses = 'absolute top-0 h-32 rounded-lg shadow-md cursor-move transition-opacity group z-20';
  const colorClass = task.completed ? 'bg-green-600' : isOverdue ? 'bg-red-600' : 'bg-blue-500';
  
  // Determine sizing based on task duration
  const isVerySmall = task.duration < 30; // Less than 30 minutes
  const isSmall = task.duration >= 30 && task.duration < 60; // 30-60 minutes
  const textSize = isVerySmall ? 'text-[10px]' : isSmall ? 'text-xs' : 'text-sm';
  const padding = isVerySmall ? 'p-1' : 'p-2';

  return (
    <div
      ref={taskRef}
      className={`${baseClasses} ${colorClass} ${task.completed ? 'opacity-75' : 'opacity-100'} ${isFocused ? 'ring-2 ring-blue-400' : ''}`}
      style={{ 
        left: `${leftPosition}%`, 
        width: `${width}%`, 
        minWidth: isVerySmall ? '40px' : '60px',
        backgroundColor: task.completed ? '#16a34a' : isOverdue ? '#dc2626' : '#3b82f6',
        border: '2px solid black'
      }}
      onMouseDown={handleMouseDown}
      onKeyDown={handleKeyDown}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      tabIndex={0}
      title={`${task.title} (${formatDuration(task.duration)})\n${formatTime(task.scheduledStart || 0)} - ${formatTime((task.scheduledStart || 0) + task.duration)}`}
    >
      <div className={`h-full ${padding} flex flex-col justify-between text-white relative overflow-hidden`}>
        <div className="flex items-start justify-between gap-1">
          <div className="flex-1 overflow-hidden min-w-0">
            <h4 className={`${textSize} font-semibold leading-tight break-words line-clamp-2`}>{task.title}</h4>
            {!isVerySmall && (
              <>
                <p className={`${textSize} opacity-90 mt-0.5`}>
                  {formatTime(task.scheduledStart || 0)} - {formatTime((task.scheduledStart || 0) + task.duration)}
                </p>
                <p className={`${textSize} opacity-75`}>{formatDuration(task.duration)}</p>
              </>
            )}
          </div>
          <div className={`flex ${isVerySmall ? 'flex-col gap-0.5' : 'gap-1'} flex-shrink-0`}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onUpdate(task.id, { completed: !task.completed });
              }}
              className={`p-1 rounded hover:bg-white/20 ${task.completed ? 'bg-white/30' : ''}`}
            >
              <Check className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(task.id);
              }}
              className="p-1 rounded hover:bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Resize handle */}
      {/* Left resize handle */}
      <div
        className="resize-handle absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/30"
        onMouseDown={handleLeftResizeStart}
      />

      {/* Right resize handle */}
      <div
        className="resize-handle absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/30"
        onMouseDown={handleResizeStart}
      />
    </div>
  );
}
