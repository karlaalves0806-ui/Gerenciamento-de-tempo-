/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ProjectStatus = 'planejado' | 'em_andamento' | 'suspenso' | 'concluido';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  estimatedHours: number;
  subordinates: string[]; // List of Subordinate IDs assigned to this project
  color: string; // Hex color code for calendar/timeline representation
}

export interface Subordinate {
  id: string;
  name: string;
  role: string;
  email: string;
  hourlyRate: number; // Cost per hour
  department: string;
  active: boolean;
}

export interface TimeLog {
  id: string;
  projectId: string;
  projectName: string;
  subordinateId: string;
  subordinateName: string;
  date: string; // YYYY-MM-DD
  hours: number; // e.g., 2.5 hours
  description: string;
}

export interface Appointment {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  durationMinutes: number;
}

export interface DatabaseState {
  projects: Project[];
  subordinates: Subordinate[];
  timeLogs: TimeLog[];
  appointments: Appointment[];
}
