/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DatabaseState } from '../types.js';
import { FileSpreadsheet, Copy, Check, Info, ArrowUpRight, BarChart3, Database, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface ExportHubProps {
  state: DatabaseState;
}

export function ExportHub({ state }: ExportHubProps) {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // Get current window/app URL safely
  const appUrl = window.location.origin;

  const feeds = [
    {
      title: 'Feed de Projetos',
      desc: 'Lista consolidada de projetos, prazos, estimativas e número de subordinados.',
      endpoint: '/api/powerbi/projects',
      filename: 'projetos.csv'
    },
    {
      title: 'Feed de Apontamento de Horas',
      desc: 'Histórico completo de lançamentos de horas com nomes, cargos, departamentos, valor da hora e custos calculados.',
      endpoint: '/api/powerbi/time-logs',
      filename: 'horas_trabalhadas.csv'
    },
    {
      title: 'Feed de Compromissos e Agenda',
      desc: 'Agenda consolidada de reuniões de alinhamento e check-ins associados aos projetos.',
      endpoint: '/api/powerbi/appointments',
      filename: 'compromissos.csv'
    },
    {
      title: 'Feed da Equipe (Subordinados)',
      desc: 'Lista de membros da equipe com carga horária realizada acumulada, projetos ativos e faturamento/custo gerado.',
      endpoint: '/api/powerbi/team',
      filename: 'equipe.csv'
    }
  ];

  const handleCopyToClipboard = (endpoint: string) => {
    const fullUrl = `${appUrl}${endpoint}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedUrl(endpoint);
    setTimeout(() => setCopiedUrl(null), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight flex items-center gap-2">
          <Database className="w-6 h-6 text-indigo-600" />
          Integração Excel & Power BI
        </h1>
        <p className="text-sm text-gray-500">Conecte seus dados em tempo real ao Excel ou Power BI através de conexões dinâmicas web (feeds OData/CSV) ou faça o download offline imediato.</p>
      </div>

      {/* Main Alert Info */}
      <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-start gap-3">
        <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div className="text-xs text-indigo-900 space-y-1.5 leading-relaxed">
          <p className="font-bold">Como funciona a integração de dados dinâmica?</p>
          <p>Diferente de exportações estáticas que você precisa baixar toda vez, nós fornecemos **Feeds de Dados Web ao Vivo (Live Web Feeds)**. O Excel e o Power BI podem ler diretamente essas URLs. Toda vez que você clicar em "Atualizar" no seu Power BI, as tabelas serão recarregadas automaticamente com as horas e projetos cadastrados aqui!</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Feeds Card grid (7 columns) */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Feeds de Dados Web ao Vivo</h2>

          {feeds.map((feed) => {
            const fullUrl = `${appUrl}${feed.endpoint}`;
            const isCopied = copiedUrl === feed.endpoint;

            return (
              <div
                key={feed.endpoint}
                className="bg-white border border-gray-100 p-5 rounded-2xl flex flex-col justify-between hover:border-gray-200 hover:shadow-2xs transition-all space-y-4"
              >
                <div className="space-y-1.5">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-gray-950 text-sm tracking-tight flex items-center gap-1.5">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      {feed.title}
                    </h3>
                    <a
                      href={feed.endpoint}
                      download={feed.filename}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 hover:underline bg-indigo-50/40 px-2 py-1 rounded-md"
                    >
                      Download CSV/Excel
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-xs text-gray-500 leading-normal">{feed.desc}</p>
                </div>

                {/* URL box with copy button */}
                <div className="flex items-center gap-2 p-2 bg-gray-50 border border-gray-100 rounded-xl">
                  <input
                    type="text"
                    readOnly
                    value={fullUrl}
                    className="flex-1 bg-transparent border-0 outline-none text-[10px] font-mono text-gray-500 select-all font-medium overflow-x-auto truncate pr-2"
                  />
                  <button
                    onClick={() => handleCopyToClipboard(feed.endpoint)}
                    className={`p-2 rounded-lg border flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                      isCopied
                        ? 'bg-emerald-50 border-emerald-150 text-emerald-600'
                        : 'bg-white border-gray-150 text-gray-500 hover:text-gray-800'
                    }`}
                    title="Copiar URL para o Power BI"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dynamic Integration Guide (5 columns) */}
        <div className="lg:col-span-5 bg-white border border-gray-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div className="space-y-5">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <BarChart3 className="w-4.5 h-4.5 text-indigo-600" />
              Guia Passo-a-Passo: Power BI
            </h2>

            {/* List of steps */}
            <ol className="space-y-4 text-xs text-gray-600 leading-relaxed list-none pl-0">
              <li className="flex gap-3">
                <span className="w-5 h-5 bg-indigo-50 text-indigo-700 rounded-md font-bold flex items-center justify-center shrink-0">1</span>
                <div>
                  <span className="font-bold text-gray-900 block mb-0.5">Copie o link do feed</span>
                  Escolha um dos feeds ao lado (ex: *Feed de Apontamento de Horas*) e clique no botão de copiar.
                </div>
              </li>
              
              <li className="flex gap-3">
                <span className="w-5 h-5 bg-indigo-50 text-indigo-700 rounded-md font-bold flex items-center justify-center shrink-0">2</span>
                <div>
                  <span className="font-bold text-gray-900 block mb-0.5">Vá em "Obter Dados" (Get Data)</span>
                  No Power BI Desktop ou Excel, localize o menu superior e clique em **Obter Dados** (Get Data) e selecione a opção **Da Web** (From Web).
                </div>
              </li>

              <li className="flex gap-3">
                <span className="w-5 h-5 bg-indigo-50 text-indigo-700 rounded-md font-bold flex items-center justify-center shrink-0">3</span>
                <div>
                  <span className="font-bold text-gray-900 block mb-0.5">Cole a URL e conecte</span>
                  Cole a URL dinâmica que você copiou no campo de texto e clique em **OK**. Deixe o nível de acesso como Anônimo/Padrão.
                </div>
              </li>

              <li className="flex gap-3">
                <span className="w-5 h-5 bg-indigo-50 text-indigo-700 rounded-md font-bold flex items-center justify-center shrink-0">4</span>
                <div>
                  <span className="font-bold text-gray-900 block mb-0.5">Configurações regionais (Excel)</span>
                  Como nossos arquivos usam o ponto-e-vírgula (`;`) e codificação UTF-8, o Power BI e Excel em português irão abrir o arquivo perfeitamente dividindo em colunas automaticamente!
                </div>
              </li>
            </ol>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100">
            <div className="p-3 bg-emerald-50/40 border border-emerald-100 rounded-xl flex items-start gap-2.5">
              <AlertCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-emerald-950 leading-relaxed">
                <span className="font-bold">Compatibilidade Total:</span> Nossos feeds incluem um caractere de cabeçalho especial (BOM) que impede erros de acentuação (como ç, á, õ) ao serem interpretados pelo Excel em computadores Windows e Mac.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
