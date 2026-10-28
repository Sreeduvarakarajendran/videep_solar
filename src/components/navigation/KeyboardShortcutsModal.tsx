import React from 'react';
import { useUIStore } from '@/stores/useUIStore';
import { 
  Keyboard, 
  X 
} from 'lucide-react';

interface ShortcutSection {
  title: string;
  shortcuts: { keys: string[]; description: string }[];
}

export const KeyboardShortcutsModal: React.FC = () => {
  const { isShortcutsOpen, setIsShortcutsOpen } = useUIStore();

  if (!isShortcutsOpen) return null;

  const sections: ShortcutSection[] = [
    {
      title: 'Global Navigation & Actions',
      shortcuts: [
        { keys: ['⌘', 'K'], description: 'Open Quick Search / Command Palette' },
        { keys: ['Ctrl', 'K'], description: 'Open Command Palette (Windows)' },
        { keys: ['⌘', 'B'], description: 'Toggle Left Sidebar (Expand / Collapse)' },
        { keys: ['Alt', 'N'], description: 'Open Quick "+ New Action" Menu' },
        { keys: ['Alt', 'W'], description: 'Toggle Solar Lifecycle Workflow Bar' },
        { keys: ['?'], description: 'Open this Keyboard Shortcuts Cheatsheet' },
        { keys: ['Esc'], description: 'Close any active modal or dropdown' },
      ],
    },
    {
      title: 'Direct Page Navigation (Press G then Key)',
      shortcuts: [
        { keys: ['G', 'D'], description: 'Go to Executive Dashboard' },
        { keys: ['G', 'L'], description: 'Go to CRM Leads & Opportunities' },
        { keys: ['G', 'Q'], description: 'Go to Solar Quotations & Pricing' },
        { keys: ['G', 'S'], description: 'Go to Sales Orders & Contracts' },
        { keys: ['G', 'I'], description: 'Go to Inventory & Warehouses' },
        { keys: ['G', 'B'], description: 'Go to Invoices & Billing' },
        { keys: ['G', 'P'], description: 'Go to Payments & Receipts' },
        { keys: ['G', 'R'], description: 'Go to Business Reports & Analytics' },
      ],
    },
    {
      title: 'Handling & Ergonomics Tips',
      shortcuts: [
        { keys: ['Tab'], description: 'Move focus forward through form inputs' },
        { keys: ['Shift', 'Tab'], description: 'Move focus backward through form inputs' },
        { keys: ['Enter'], description: 'Submit active dialog or confirm action' },
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 select-none animate-in fade-in duration-200"
      onClick={() => setIsShortcutsOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-solar-500/15 text-solar-700 flex items-center justify-center font-bold">
              <Keyboard className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-navy-950">Keyboard Shortcuts & Handling</h3>
              <p className="text-[11px] text-slate-500">Navigate and execute actions with extreme speed</p>
            </div>
          </div>
          <button
            onClick={() => setIsShortcutsOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shortcuts Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {sections.map((section) => (
            <div key={section.title} className="space-y-2.5">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {section.title}
              </h4>
              <div className="space-y-2">
                {section.shortcuts.map((sc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                  >
                    <span className="text-slate-700 font-medium">{sc.description}</span>
                    <div className="flex items-center gap-1 shrink-0 ml-3">
                      {sc.keys.map((k, kIdx) => (
                        <React.Fragment key={kIdx}>
                          <kbd className="px-2 py-1 text-[11px] font-mono font-bold text-navy-900 bg-white border border-slate-200 rounded-md shadow-2xs">
                            {k}
                          </kbd>
                          {kIdx < sc.keys.length - 1 && (
                            <span className="text-slate-400 text-[10px] font-bold">+</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Tip: Press <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded font-mono">?</kbd> anytime to open this helper</span>
          <button
            onClick={() => setIsShortcutsOpen(false)}
            className="px-3 py-1.5 rounded-lg bg-navy-900 text-white font-semibold text-xs hover:bg-navy-800 transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
