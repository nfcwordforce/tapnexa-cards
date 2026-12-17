'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface WorkspaceContextType {
  workspaceId: string | null;
  setWorkspaceId: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

// Fallback workspace ID from environment (for production)
const FALLBACK_WORKSPACE_ID = process.env.NEXT_PUBLIC_FALLBACK_WORKSPACE_ID || '';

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
            return;
          }
        } else if (res.status === 404) {
          console.warn('No workspace found in database');
        }
      } catch (err) {
        console.error('Failed to fetch workspace:', err);
      }

      // Fallback: use environment variable if available
      if (FALLBACK_WORKSPACE_ID) {
        console.log('Using fallback workspace ID from environment');
        localStorage.setItem('tapnexa_workspace_id', FALLBACK_WORKSPACE_ID);
        setWorkspaceId(FALLBACK_WORKSPACE_ID);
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