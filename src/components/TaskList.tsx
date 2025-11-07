import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Task } from '../App';
import { TaskCard } from './TaskCard';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';

interface TaskListProps {
  tasks: Task[];
  onAddTask: (title: string, duration: number) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
}

export function TaskList({ tasks, onAddTask, onUpdateTask, onDeleteTask }: TaskListProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('30');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalMinutes = parseInt(hours) * 60 + parseInt(minutes);
    if (title.trim() && totalMinutes > 0) {
      onAddTask(title.trim(), totalMinutes);
      setTitle('');
      setHours('0');
      setMinutes('30');
      setIsOpen(false);
    }
  };

  return (
    <div className="mb-8">
      <h2 className="mb-4 text-gray-900">Tasks</h2>
      <div className="flex items-start gap-4 flex-wrap">
        {tasks.map(task => (
          <TaskCard 
            key={task.id} 
            task={task} 
            onUpdate={onUpdateTask}
            onDelete={onDeleteTask}
          />
        ))}
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <button className="w-12 h-12 rounded-full bg-gray-300 hover:bg-gray-400 transition-colors flex items-center justify-center">
              <Plus className="w-6 h-6 text-gray-700" />
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Task</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Task Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter task title"
                  required
                />
              </div>
              <div>
                <Label htmlFor="duration">Duration</Label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      id="hours"
                      type="number"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      min="0"
                      placeholder="Hours"
                      required
                    />
                    <span className="text-xs text-gray-500 mt-1">Hours</span>
                  </div>
                  <div className="flex-1">
                    <Input
                      id="minutes"
                      type="number"
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                      min="0"
                      max="59"
                      placeholder="Minutes"
                      required
                    />
                    <span className="text-xs text-gray-500 mt-1">Minutes</span>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Task</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
