import { useState, useEffect } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { TaskList } from './components/TaskList';
import { Timeline } from './components/Timeline';
import { DayCounter } from './components/DayCounter';

export interface Task {
  id: string;
  title: string;
  duration: number; // in minutes
  completed: boolean;
  scheduledStart?: number; // minutes from midnight
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: '1', title: 'Team Meeting', duration: 60, completed: false },
    { id: '2', title: 'Code Review', duration: 45, completed: false },
  ]);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [dayStartHour, setDayStartHour] = useState(0); // 12 AM
  const [dayEndHour, setDayEndHour] = useState(24); // 11:59 PM (24 = end of day)

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const addTask = (title: string, duration: number) => {
    const newTask: Task = {
      id: Date.now().toString(),
      title,
      duration,
      completed: false,
    };
    setTasks([...tasks, newTask]);
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks(tasks.map(task => 
      task.id === id ? { ...task, ...updates } : task
    ));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(task => task.id !== id));
  };

  const scheduleTask = (id: string, startTime: number) => {
    setTasks(prev => {
      const next = prev.map(task => task.id === id ? { ...task, scheduledStart: startTime } : task);
      return next;
    });
  };

  const unscheduledTasks = tasks.filter(task => task.scheduledStart === undefined);
  const scheduledTasks = tasks.filter(task => task.scheduledStart !== undefined);

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-gray-900">Time Management</h1>
            <DayCounter currentTime={currentTime} tasks={scheduledTasks} />
          </div>
          
          <TaskList 
            tasks={unscheduledTasks} 
            onAddTask={addTask}
            onUpdateTask={updateTask}
            onDeleteTask={deleteTask}
          />
          
          <Timeline 
            tasks={scheduledTasks}
            currentTime={currentTime}
            dayStartHour={dayStartHour}
            dayEndHour={dayEndHour}
            onScheduleTask={scheduleTask}
            onUpdateTask={updateTask}
            onDeleteTask={deleteTask}
            onDayRangeChange={(start, end) => {
              setDayStartHour(start);
              setDayEndHour(end);
            }}
          />
        </div>
      </div>
    </DndProvider>
  );
}
