/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Mail } from 'lucide-react';

interface HeaderProps {
  onOpenEmail: () => void;
  showEmailButton?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onOpenEmail, showEmailButton = true }) => {
  return (
    <header className="bg-[#003865] text-white border-b-[3px] border-[#006FBA]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          Prevención UNITEC
        </span>

        {showEmailButton && (
          <button
            type="button"
            onClick={onOpenEmail}
            title="Enviar resumen del plan preventivo por correo electrónico"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#E67700] hover:bg-[#F58814] text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm hover:shadow-[0_4px_12px_rgba(245,136,20,0.38)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Enviar por email</span>
          </button>
        )}
      </div>
    </header>
  );
};
