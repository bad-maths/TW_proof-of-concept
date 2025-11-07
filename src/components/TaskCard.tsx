import { useDrag } from 'react-dnd';
import { Clock, Trash2, Edit2, Check } from 'lucide-react';
import { Task } from '../App';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';

interface TaskCardProps {
  task: Task;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onDelete: (id: string) => void;
}

export function TaskCard({ task, onUpdate, onDelete }: TaskCardProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [hours, setHours] = useState(Math.floor(task.duration / 60).toString());
  const [minutes, setMinutes] = useState((task.duration % 60).toString());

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

  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'TASK',
    item: { task },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalMinutes = parseInt(hours) * 60 + parseInt(minutes);
    if (title.trim() && totalMinutes > 0) {
      onUpdate(task.id, { title: title.trim(), duration: totalMinutes });
      setIsEditOpen(false);
    }
  };

  return (
    <>
      <div
        ref={drag}
        className={`rounded-lg p-4 w-44 cursor-move transition-opacity border ${
          isDragging ? 'opacity-50' : 'opacity-100'
        } ${task.completed ? 'bg-green-50 border-green-300' : 'bg-gray-200 border-transparent'}`}
      >
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-gray-900 flex-1 mr-2">{task.title}</h3>
          <div className="flex gap-1">
            <button
              onClick={() => onUpdate(task.id, { completed: !task.completed })}
              className={`p-1 rounded ${task.completed ? 'bg-green-200 text-green-800' : 'text-gray-600 hover:text-gray-900'}`}
            >
              <Check className="w-3 h-3" />
            </button>
            <button
              onClick={() => setIsEditOpen(true)}
              className="text-gray-600 hover:text-gray-900 p-1"
            >
              <Edit2 className="w-3 h-3" />
            </button>
            <button
              onClick={() => onDelete(task.id)}
              className="text-gray-600 hover:text-red-600 p-1"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1 text-gray-600">
          <Clock className="w-4 h-4" />
          <span className="text-sm">{formatDuration(task.duration)}</span>
        </div>
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Task Title</Label>
              <Input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="edit-duration">Duration</Label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    id="edit-hours"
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
                    id="edit-minutes"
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
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
