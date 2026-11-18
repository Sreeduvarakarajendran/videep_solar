import React, { useState, useRef, useEffect, useMemo } from 'react';
import { MapPin, ChevronDown, Search, Check, X } from 'lucide-react';

export interface GlobalLocationDropdownProps {
  selectedLocation: string;
  onLocationChange: (location: string) => void;
  availableLocations: string[];
  locationCounts?: Record<string, number>;
  totalLeadsCount: number;
}

export const GlobalLocationDropdown: React.FC<GlobalLocationDropdownProps> = ({
  selectedLocation,
  onLocationChange,
  availableLocations,
  locationCounts = {},
  totalLeadsCount,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Filter locations based on search query
  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) {
      return availableLocations;
    }
    const q = searchQuery.toLowerCase().trim();
    return availableLocations.filter((loc) => loc.toLowerCase().includes(q));
  }, [availableLocations, searchQuery]);

  const activeLabel = selectedLocation === 'ALL' ? 'All Locations' : selectedLocation;
  const activeCount = selectedLocation === 'ALL' 
    ? totalLeadsCount 
    : (locationCounts[selectedLocation] ?? 0);

  const handleSelect = (loc: string) => {
    onLocationChange(loc);
    setIsOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold shadow-2xs transition-all cursor-pointer ${
          selectedLocation !== 'ALL'
            ? 'bg-amber-500/10 border-amber-500/40 text-amber-900 hover:bg-amber-500/20'
            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
        }`}
        title="Select Location to filter entire CRM module"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
          selectedLocation !== 'ALL' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500'
        }`}>
          <MapPin className="h-3 w-3 stroke-[2.5]" />
        </div>

        <div className="flex items-center gap-1.5 text-left">
          <span className="text-[11px] text-slate-500 font-medium">Location:</span>
          <span className="font-bold text-xs text-slate-900 max-w-[140px] truncate">
            {activeLabel}
          </span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
            selectedLocation !== 'ALL'
              ? 'bg-amber-500 text-white'
              : 'bg-slate-100 text-slate-600'
          }`}>
            {activeCount}
          </span>
        </div>

        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-72 rounded-xl bg-white shadow-xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Search Box Header */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search locations..."
                className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500/50 shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-2 p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Location Options List */}
          <div className="max-h-60 overflow-y-auto p-1 divide-y divide-slate-50 text-xs">
            {/* "All Locations" option (always shown when not searching or when query matches 'all') */}
            {(!searchQuery || 'all locations'.includes(searchQuery.toLowerCase())) && (
              <button
                type="button"
                onClick={() => handleSelect('ALL')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                  selectedLocation === 'ALL'
                    ? 'bg-amber-50 text-amber-900 font-bold'
                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-2 h-2 rounded-full ${
                    selectedLocation === 'ALL' ? 'bg-amber-500' : 'bg-slate-300'
                  }`} />
                  <span className="truncate">All Locations</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-600 font-semibold">
                    {totalLeadsCount}
                  </span>
                  {selectedLocation === 'ALL' && <Check className="h-3.5 w-3.5 text-amber-600 stroke-[3]" />}
                </div>
              </button>
            )}

            {/* Filtered Dynamic Locations */}
            {filteredLocations.map((loc) => {
              const count = locationCounts[loc] ?? 0;
              const isSelected = selectedLocation.toLowerCase() === loc.toLowerCase();

              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => handleSelect(loc)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50 text-amber-900 font-bold'
                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-amber-600' : 'text-slate-400'
                    }`} />
                    <span className="truncate">{loc}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-600 font-semibold">
                      {count}
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-amber-600 stroke-[3]" />}
                  </div>
                </button>
              );
            })}

            {filteredLocations.length === 0 && searchQuery && (
              <div className="py-6 px-3 text-center text-xs text-slate-400">
                No locations matching "{searchQuery}"
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

