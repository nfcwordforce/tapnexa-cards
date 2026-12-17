'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface WorkspaceContextType {
  workspaceId: string | null;
  setWorkspaceId: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  useEffect(() => {
    // In production, get from auth session or URL
    // For now, use the seeded workspace ID
    const stored = localStorage.getItem('tapnexa_workspace_id');
    if (stored) {
      setWorkspaceId(stored);
    }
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