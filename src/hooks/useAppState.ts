/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { DatabaseState, Project, Subordinate, TimeLog, Appointment } from '../types.js';

export function useAppState() {
  const [state, setState] = useState<DatabaseState>({
    projects: [],
    subordinates: [],
    timeLogs: [],
    appointments: [],
  });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch state from server
  const fetchState = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/data');
      if (!res.ok) {
        throw new Error('Falha ao carregar dados do servidor');
      }
      const data = (await res.json()) as DatabaseState;
      setState(data);
      setError(null);
    } catch (err: any) {
      console.warn('Erro ao buscar dados do servidor, tentando carregar localmente:', err);
      setError('Carregando offline. Alterações serão salvas localmente e sincronizadas quando possível.');
      
      // LocalStorage fallback
      const local = localStorage.getItem('gerenciador_projetos_db');
      if (local) {
        try {
          setState(JSON.parse(local));
        } catch {
          // ignore parsing issues
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Save state to server & LocalStorage
  const saveState = async (newState: DatabaseState) => {
    setState(newState);
    // LocalStorage backup
    localStorage.setItem('gerenciador_projetos_db', JSON.stringify(newState));

    try {
      setSyncing(true);
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newState),
      });
      if (!res.ok) {
        throw new Error('Erro na resposta do servidor');
      }
      setSyncing(false);
    } catch (err) {
      console.error('Falha ao salvar no servidor:', err);
      setSyncing(false);
      // We don't block the UI - localstorage has it saved
    }
  };

  // Run on mount
  useEffect(() => {
    fetchState();
  }, [fetchState]);

  // Project Actions
  const addProject = async (project: Project) => {
    const newState = {
      ...state,
      projects: [...state.projects, project],
    };
    await saveState(newState);
  };

  const updateProject = async (updatedProject: Project) => {
    const newState = {
      ...state,
      projects: state.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
    };
    await saveState(newState);
  };

  const deleteProject = async (projectId: string) => {
    const newState = {
      ...state,
      projects: state.projects.filter((p) => p.id !== projectId),
      // Clean up orphaned tasks, time logs and appointments if needed
      timeLogs: state.timeLogs.filter((log) => log.projectId !== projectId),
      appointments: state.appointments.filter((app) => app.projectId !== projectId),
    };
    await saveState(newState);
  };

  // Subordinate Actions
  const addSubordinate = async (subordinate: Subordinate) => {
    const newState = {
      ...state,
      subordinates: [...state.subordinates, subordinate],
    };
    await saveState(newState);
  };

  const updateSubordinate = async (updatedSub: Subordinate) => {
    const newState = {
      ...state,
      subordinates: state.subordinates.map((s) => (s.id === updatedSub.id ? updatedSub : s)),
    };
    await saveState(newState);
  };

  const deleteSubordinate = async (subordinateId: string) => {
    const newState = {
      ...state,
      subordinates: state.subordinates.filter((s) => s.id !== subordinateId),
      // Remove subordinate reference from projects
      projects: state.projects.map((p) => ({
        ...p,
        subordinates: p.subordinates.filter((id) => id !== subordinateId),
      })),
      // Remove logs assigned to subordinate
      timeLogs: state.timeLogs.filter((log) => log.subordinateId !== subordinateId),
    };
    await saveState(newState);
  };

  // Time Log Actions
  const addTimeLog = async (log: TimeLog) => {
    const newState = {
      ...state,
      timeLogs: [log, ...state.timeLogs], // Prepend for latest-first
    };
    await saveState(newState);
  };

  const deleteTimeLog = async (logId: string) => {
    const newState = {
      ...state,
      timeLogs: state.timeLogs.filter((log) => log.id !== logId),
    };
    await saveState(newState);
  };

  // Appointment Actions
  const addAppointment = async (app: Appointment) => {
    const newState = {
      ...state,
      appointments: [...state.appointments, app],
    };
    await saveState(newState);
  };

  const deleteAppointment = async (appId: string) => {
    const newState = {
      ...state,
      appointments: state.appointments.filter((app) => app.id !== appId),
    };
    await saveState(newState);
  };

  return {
    state,
    loading,
    syncing,
    error,
    addProject,
    updateProject,
    deleteProject,
    addSubordinate,
    updateSubordinate,
    deleteSubordinate,
    addTimeLog,
    deleteTimeLog,
    addAppointment,
    deleteAppointment,
    refetch: fetchState,
  };
}
