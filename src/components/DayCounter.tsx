import { Clock } from 'lucide-react';
import { Task } from '../App';

interface DayCounterProps {
  currentTime: Date;
  tasks: Task[];
}

export function DayCounter({ currentTime, tasks }: DayCounterProps) {
  const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
  const minutesLeftInDay = 1440 - currentMinutes; // 1440 minutes in a day
  const hoursLeft = Math.floor(minutesLeftInDay / 60);
  const minutesLeft = minutesLeftInDay % 60;

  // Calculate scheduled time
  const scheduledMinutes = tasks.reduce((total, task) => total + task.duration, 0);
  const scheduledHours = Math.floor(scheduledMinutes / 60);
  const scheduledMins = scheduledMinutes % 60;

  // Calculate completed time
  const completedMinutes = tasks
    .filter(task => task.completed)
    .reduce((total, task) => total + task.duration, 0);
  const completedHours = Math.floor(completedMinutes / 60);
  const completedMins = completedMinutes % 60;

  const formatTime = (date: Date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const period = hours < 12 ? 'AM' : 'PM';
    const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    return `${displayHours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')} ${period}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-gray-600" />
          <div>
            <p className="text-xs text-gray-500">Current Time</p>
            <p className="text-gray-900">{formatTime(currentTime)}</p>
          </div>
        </div>
        
        <div className="h-10 w-px bg-gray-200" />
        
        <div>
          <p className="text-xs text-gray-500">Time Left Today</p>
          <p className="text-gray-900">
            {hoursLeft}h {minutesLeft}m
          </p>
        </div>
        
        <div className="h-10 w-px bg-gray-200" />
        
        <div>
          <p className="text-xs text-gray-500">Scheduled</p>
          <p className="text-gray-900">
            {scheduledHours}h {scheduledMins}m
          </p>
        </div>
        
        <div className="h-10 w-px bg-gray-200" />
        
        <div>
          <p className="text-xs text-gray-500">Completed</p>
          <p className="text-green-600">
            {completedHours}h {completedMins}m
          </p>
        </div>
      </div>
    </div>
  );
}
