import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { playAllCompleteSound, playTaskCompleteSound } from '../services/sound';
import { useTraceStore } from '../store/traceStore';
import type { Note } from '../types';

type Props = {
  note: Note;
};

export function NoteWindow({ note }: Props) {
  const [input, setInput] = useState('');
  const [isPinned, setPinned] = useState(note.pinned);
  const addTask = useTraceStore((state) => state.addTask);
  const completeTask = useTraceStore((state) => state.completeTask);
  const archiveNote = useTraceStore((state) => state.archiveNote);
  const closeNoteWindow = useTraceStore((state) => state.closeNoteWindow);
  const setNotePinned = useTraceStore((state) => state.setNotePinned);

  const completedCount = useMemo(() => note.tasks.filter((task) => task.completed).length, [note.tasks]);
  const allDone = note.tasks.length > 0 && completedCount === note.tasks.length;

  useEffect(() => {
    setPinned(note.pinned);
  }, [note.pinned]);

  useEffect(() => {
    const stopPinState = window.traceDesktop?.onNotePinState(async (payload) => {
      if (payload.noteId !== note.id) return;
      setPinned(payload.isPinned);
      await setNotePinned(note.id, payload.isPinned);
    });

    return () => {
      stopPinState?.();
    };
  }, [note.id, setNotePinned]);

  const onAddTask = async (event: FormEvent) => {
    event.preventDefault();
    const value = input.trim();
    if (!value) return;
    await addTask(note.id, value);
    setInput('');
  };

  const onToggleTask = async (taskId: string) => {
    const updatedTasks = note.tasks.map((task) => (task.id === taskId ? { ...task, completed: !task.completed } : task));
    const allDoneAfterToggle = updatedTasks.length > 0 && updatedTasks.every((task) => task.completed);

    await completeTask(note.id, taskId);
    playTaskCompleteSound();

    if (allDoneAfterToggle) playAllCompleteSound();
  };

  const onTogglePin = async () => {
    window.traceDesktop?.toggleNotePinEvent(note.id);
  };

  const onArchive = async () => {
    await archiveNote(note.id);
    await closeNoteWindow(note.id);
  };

  return (
    <main className="note-shell">
      <section className={`note note-${note.texture}`}>
        <header className="note-titlebar">
          <h3>{note.title}</h3>
          <div className="row title-actions">
            <span className={`pin-indicator ${isPinned ? 'pinned' : 'unpinned'}`}>{isPinned ? 'Pinned' : 'Unpinned'}</span>
            <button className="ghost" onClick={onTogglePin}>{isPinned ? 'Unpin' : 'Pin'}</button>
            <button className="ghost" onClick={onArchive}>Archive</button>
          </div>
        </header>

        <form onSubmit={onAddTask} className="add-task">
          <input
            placeholder="Write a task..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={120}
          />
          <button>Add</button>
        </form>

        <section className="task-list">
          <AnimatePresence>
            {note.tasks.map((task) => (
              <motion.label
                key={task.id}
                layout
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className={`task ${task.completed ? 'task-completed' : ''}`}
              >
                <input type="checkbox" checked={task.completed} onChange={() => onToggleTask(task.id)} />
                <span>{task.text}</span>
              </motion.label>
            ))}
          </AnimatePresence>
        </section>

        <footer>
          <span>{completedCount} / {note.tasks.length} complete</span>
          {allDone && (
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="badge">
              All done
            </motion.span>
          )}
        </footer>
      </section>
    </main>
  );
}
