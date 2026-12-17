'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getWorkspace } from '@/lib/api';

interface WorkspaceContextType {
  workspaceId: string | null;
  setWorkspaceId: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  useEffect(() => {
    // First check localStorage
    const stored = localStorage.getItem('tapnexa_workspace_id');
    if (stored) {
      setWorkspaceId(stored);
      return;
    }

    // If not in localStorage, fetch from API
    const fetchWorkspace = async () => {
      try {
        const res = await fetch('/api/workspace');
        if (res.ok) {
          const { workspace } = await res.json();
          if (workspace?.id) {
            localStorage.setItem('tapnexa_workspace_id', workspace.id);
            setWorkspaceId(workspace.id);
          }
        }
      } catch (err) {
        console.error('Failed to fetch workspace:', err);
      }
    };
    fetchWorkspace();
  }, []);

  const setWorkspaceIdWithStorage = (id: string) => {
    localStorage.setItem('tapnexa_workspace_id', id);
    setWorkspaceId(id);
  };

  return (
    <WorkspaceContext.Provider value={{ workspaceId, setWorkspaceId: setWorkspaceIdWithStorage }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
}