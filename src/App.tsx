/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useAppState } from './hooks/useAppState.js';
import { Dashboard } from './components/Dashboard.js';
import { ProjectList } from './components/ProjectList.js';
import { TimeTracker } from './components/TimeTracker.js';
import { ScheduleView } from './components/ScheduleView.js';
import { TeamManager } from './components/TeamManager.js';
import { ExportHub } from './components/ExportHub.js';
import { LayoutDashboard, Briefcase, Clock, Calendar, Users, Database, RefreshCw, Cloud, AlertCircle, Wifi, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const {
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
    refetch,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [activeTimerProjectId, setActiveTimerProjectId] = useState<string | undefined>(undefined);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleQuickStartTimer = (projectId: string) => {
    setActiveTimerProjectId(projectId);
    setActiveTab('tracker');
  };

  const handleClearTimerTrigger = () => {
    setActiveTimerProjectId(undefined);
  };

  const navItems = [
    { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
    { id: 'projects', label: 'Projetos', icon: Briefcase },
    { id: 'tracker', label: 'Controle de Horas', icon: Clock },
    { id: 'schedule', label: 'Agenda & Cronograma', icon: Calendar },
    { id: 'team', label: 'Equipe', icon: Users },
    { id: 'export', label: 'Excel & Power BI', icon: Database },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-sm text-gray-500 font-sans font-medium">Iniciando Banco de Dados local e sincronizando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f7f3] text-gray-900 flex flex-col font-sans">
      {/* Upper Top Navbar */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40 px-4 py-3 md:px-8 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          {/* Logo */}
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-200">
            <Briefcase className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-base md:text-lg font-display font-bold tracking-tight text-gray-900">
              Gerenciador de Projetos
            </h1>
            <p className="text-[10px] text-gray-400 font-medium">Controle de Horas, Equipe & Power BI</p>
          </div>
        </div>

        {/* Sync & Connection Info */}
        <div className="flex items-center gap-4">
          {error ? (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg text-xs font-semibold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Offline</span>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-gray-400">
              <Cloud className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Nuvem sincronizada</span>
              {syncing && (
                <RefreshCw className="w-3 h-3 text-indigo-500 animate-spin shrink-0" />
              )}
            </div>
          )}

          {/* User profile identifier (Humid and elegant) */}
          <div className="flex items-center gap-2.5 pl-3 border-l border-gray-100">
            <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
              KA
            </div>
            <div className="hidden md:block text-left leading-none">
              <span className="text-xs font-bold text-gray-800 block">Karla Alves</span>
              <span className="text-[10px] text-gray-400">Administrador</span>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1.5 hover:bg-gray-50 text-gray-500 hover:text-gray-900 border border-gray-100 rounded-lg lg:hidden transition-all cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Main Structural Wrapper */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-8xl w-full mx-auto">
        {/* Sidebar Navigation - Desktop */}
        <aside className="hidden lg:block w-64 bg-white border-r border-gray-100 p-5 space-y-6 shrink-0">
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block px-3">
              Módulos do Sistema
            </span>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick instructions / Help widget */}
          <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl space-y-2">
            <span className="text-[10px] font-bold text-indigo-700 tracking-wider uppercase block">Banco de Dados Ativo</span>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Todos os seus registros de tempo, projetos futuros e subordinados são persistidos em tempo real no servidor e podem ser integrados dinamicamente ao Excel e Power BI.
            </p>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-white border-b border-gray-100 px-4 py-3 flex flex-col gap-2 shadow-xs"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active View Content Workspace Area */}
        <main className="flex-1 p-4 md:p-8 overflow-x-hidden">
          {error && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-800">
                <span className="font-bold block mb-0.5">Modo de Operação Offline</span>
                {error}
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard
                  state={state}
                  onNavigate={setActiveTab}
                  onQuickStartTimer={handleQuickStartTimer}
                />
              )}

              {activeTab === 'projects' && (
                <ProjectList
                  projects={state.projects}
                  subordinates={state.subordinates}
                  timeLogs={state.timeLogs}
                  onAddProject={addProject}
                  onUpdateProject={updateProject}
                  onDeleteProject={deleteProject}
                />
              )}

              {activeTab === 'tracker' && (
                <TimeTracker
                  projects={state.projects}
                  subordinates={state.subordinates}
                  timeLogs={state.timeLogs}
                  onAddTimeLog={addTimeLog}
                  onDeleteTimeLog={deleteTimeLog}
                  activeTimerProjectId={activeTimerProjectId}
                  onClearActiveTimerProject={handleClearTimerTrigger}
                />
              )}

              {activeTab === 'schedule' && (
                <ScheduleView
                  projects={state.projects}
                  appointments={state.appointments}
                  onAddAppointment={addAppointment}
                  onDeleteAppointment={deleteAppointment}
                />
              )}

              {activeTab === 'team' && (
                <TeamManager
                  subordinates={state.subordinates}
                  projects={state.projects}
                  timeLogs={state.timeLogs}
                  onAddSubordinate={addSubordinate}
                  onUpdateSubordinate={updateSubordinate}
                  onDeleteSubordinate={deleteSubordinate}
                />
              )}

              {activeTab === 'export' && (
                <ExportHub state={state} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Footer System Credit */}
      <footer className="bg-white border-t border-gray-50 px-4 py-4 text-center text-[10px] text-gray-400 font-mono">
        Gerenciador de Projetos Corporativo v1.2.0 • Sincronização Web Ativa • UTF-8 CSV Excel Compliant
      </footer>
    </div>
  );
}
