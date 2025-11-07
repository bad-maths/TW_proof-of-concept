import { useRef, useState, useEffect } from 'react';
import { useDrop } from 'react-dnd';
import { Task } from '../App';
import { TimelineTask } from './TimelineTask';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { Clock } from 'lucide-react';

interface TimelineProps {
  tasks: Task[];
  currentTime: Date;
  dayStartHour: number;
  dayEndHour: number;
  onScheduleTask: (id: string, startTime: number) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onDayRangeChange: (startHour: number, endHour: number) => void;
}

export function Timeline({ tasks, currentTime, dayStartHour, dayEndHour, onScheduleTask, onUpdateTask, onDeleteTask, onDayRangeChange }: TimelineProps) {
  const timelineRef = useRef<HTMLDivElement>(null); // inner wide content
  const containerRef = useRef<HTMLDivElement>(null); // outer border box
  const pendingScrollLeftRef = useRef<number | null>(null);

  // Zoom: pixels per minute (default ~1.6667 px/min for 60 min -> 100px)
  const [pxPerMinute, setPxPerMinute] = useState<number>(100 / 60);

  // Calculate the range in minutes
  const dayStartMinutes = dayStartHour * 60;
  const dayEndMinutes = dayEndHour * 60;
  const totalMinutes = dayEndMinutes - dayStartMinutes;
  const hourCount = dayEndHour - dayStartHour;

  const scrollToCurrentTime = () => {
    const viewport = containerRef.current?.querySelector('[data-radix-scroll-area-viewport]') as HTMLDivElement | null;
    if (!viewport || !timelineRef.current) return;
    
    const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    const minutesFromStart = currentMinutes - dayStartMinutes;
    const currentPosition = minutesFromStart / totalMinutes;
    const contentWidth = totalMinutes * pxPerMinute;
    const scrollPosition = currentPosition * contentWidth - (viewport.offsetWidth / 2);
    
    viewport.scrollTo({ left: Math.max(0, scrollPosition), behavior: 'smooth' });
  };

  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'TASK',
    drop: (item: { task: Task }, monitor) => {
      const offset = monitor.getClientOffset();
      if (offset && timelineRef.current && containerRef.current) {
        const viewport = containerRef.current.querySelector('[data-radix-scroll-area-viewport]') as HTMLDivElement | null;
        const content = timelineRef.current as HTMLDivElement;
        const viewportRect = viewport?.getBoundingClientRect();
        const scrollLeft = viewport ? viewport.scrollLeft : 0;
        const xInViewport = viewportRect ? offset.x - viewportRect.left : 0;
        const contentX = xInViewport + scrollLeft;
        const contentWidth = totalMinutes * pxPerMinute;
        const relativePosition = contentX / contentWidth;
        const minuteFromStart = Math.round(relativePosition * totalMinutes);
        const absoluteMinute = dayStartMinutes + minuteFromStart;
        const clamped = Math.max(dayStartMinutes, Math.min(dayEndMinutes - item.task.duration, absoluteMinute));
        onScheduleTask(item.task.id, clamped);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }), [dayStartMinutes, dayEndMinutes, totalMinutes, pxPerMinute]);

  // Generate hour labels
  const hours = Array.from({ length: hourCount + 1 }, (_, i) => dayStartHour + i);

  // Calculate current time position
  const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
  const minutesFromStart = currentMinutes - dayStartMinutes;
  const currentPosition = (minutesFromStart / totalMinutes) * 100;

  // Apply pending scroll after zoom re-render
  useEffect(() => {
    const viewport = containerRef.current?.querySelector('[data-radix-scroll-area-viewport]') as HTMLDivElement | null;
    if (viewport && pendingScrollLeftRef.current !== null) {
      viewport.scrollLeft = pendingScrollLeftRef.current;
      pendingScrollLeftRef.current = null;
    }
  }, [pxPerMinute]);

  // Handle ctrl + wheel zoom on the viewport
  useEffect(() => {
    const viewport = containerRef.current?.querySelector('[data-radix-scroll-area-viewport]') as HTMLDivElement | null;
    if (!viewport) return;

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const oldPx = pxPerMinute;
      // Use exponential scale for smooth zoom
      const factor = Math.exp(-e.deltaY * 0.0015);
      const minPx = 100 / 120; // ~0.833 px/min (zoomed out)
      const maxPx = 12;        // up to 12 px/min (zoomed in)
      let next = Math.max(minPx, Math.min(maxPx, oldPx * factor));
      if (Math.abs(next - oldPx) < 0.0001) return;

      // Anchor around cursor X: keep the minute under cursor fixed
      const viewportRect = viewport.getBoundingClientRect();
      const xInViewport = e.clientX - viewportRect.left;
      const contentWidthOld = totalMinutes * oldPx;
      const scrollLeft = viewport.scrollLeft;
      const contentX = scrollLeft + xInViewport;
      const minuteAtPointer = dayStartMinutes + (contentX / contentWidthOld) * totalMinutes;

      const contentWidthNew = totalMinutes * next;
      const newContentX = ((minuteAtPointer - dayStartMinutes) / totalMinutes) * contentWidthNew;
      const unclamped = newContentX - xInViewport;
      const maxScroll = Math.max(0, contentWidthNew - viewport.clientWidth);
      pendingScrollLeftRef.current = Math.max(0, Math.min(maxScroll, unclamped));
      setPxPerMinute(next);
    };

    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel as EventListener);
  }, [pxPerMinute, totalMinutes, dayStartMinutes]);

  const handleTaskMove = (id: string, newStartTime: number) => {
    onScheduleTask(id, newStartTime);
  };

  const handleTaskResize = (id: string, newDuration: number) => {
    onUpdateTask(id, { duration: newDuration });
  };

  return (
    <div className="mt-8">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-gray-900">Timeline</h2>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <label className="text-gray-600">Start:</label>
            <select
              value={dayStartHour}
              onChange={(e) => onDayRangeChange(Number(e.target.value), dayEndHour)}
              className="border border-gray-300 rounded px-2 py-1"
            >
              {Array.from({ length: 24 }, (_, i) => i).map((hour) => (
                <option key={hour} value={hour} disabled={hour >= dayEndHour}>
                  {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                </option>
              ))}
            </select>
            <label className="text-gray-600 ml-2">End:</label>
            <select
              value={dayEndHour}
              onChange={(e) => onDayRangeChange(dayStartHour, Number(e.target.value))}
              className="border border-gray-300 rounded px-2 py-1"
            >
              {Array.from({ length: 25 }, (_, i) => i).map((hour) => (
                <option key={hour} value={hour} disabled={hour <= dayStartHour}>
                  {hour === 0 ? '12 AM' : hour === 24 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={scrollToCurrentTime}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
            title="Scroll to current time"
          >
            <Clock className="w-4 h-4" />
            <span>Go to Now</span>
          </button>
        </div>
      </div>
      <div
        ref={(node) => {
          containerRef.current = node as HTMLDivElement | null;
          if (node) drop(node);
        }}
        className={`bg-white border-2 ${
          isOver ? 'border-blue-400' : 'border-gray-200'
        } rounded-lg transition-colors`}
      >
        <ScrollArea className="w-full">
          <div
            ref={(node) => {
              timelineRef.current = node as HTMLDivElement | null;
            }}
            className="relative p-4 min-h-48"
            style={{ width: `${totalMinutes * pxPerMinute}px` }}
          >
            {/* Hour markers */}
            <div className="relative" style={{ height: '200px' }}>
              <div className="absolute inset-0 flex pointer-events-none">
                {Array.from({ length: hourCount }, (_, i) => dayStartHour + i).map((hour) => {
                  const cellWidth = 60 * pxPerMinute;
                  // Determine minor tick step based on zoom (min 5 minutes)
       