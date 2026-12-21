import { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import TaskModal from '../tasks/TaskModal';
import { useTasks } from '../../context/TaskContext';

export default function AppShell({ title, subtitle, children, showNewTaskButton = true }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const { createTask, fetchStats } = useTasks();

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleCreate = async (payload) => {
    await createTask(payload);
    setCreateModalOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-surface-canvas">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={title}
          subtitle={subtitle}
          onMenuClick={() => setSidebarOpen(true)}
          onNewTask={showNewTaskButton ? () => setCreateModalOpen(true) : null}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <TaskModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
}
