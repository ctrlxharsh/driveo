'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Fuse, { FuseResult } from 'fuse.js';
import { Search, X, Car, Tag, Wrench, Loader2 } from 'lucide-react';

export interface SearchSuggestion {
  type: 'brand' | 'model' | 'trim';
  label: string;
  subLabel?: string;
  searchValue: string;
}

interface FuzzySearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const TYPE_META: Record<SearchSuggestion['type'], { icon: React.ElementType; color: string; bg: string; label: string }> = {
  brand: { icon: Car,    color: 'text-blue-600',   bg: 'bg-blue-50',   label: 'Make'  },
  model: { icon: Tag,    color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Model' },
  trim:  { icon: Wrench, color: 'text-amber-600',  bg: 'bg-amber-50',  label: 'Trim'  },
};

let fuseInstance: Fuse<SearchSuggestion> | null = null;
let cachedSuggestions: SearchSuggestion[] | null = null;

export default function FuzzySearchBox({ value, onChange, placeholder }: FuzzySearchBoxProps) {
  const [inputVal, setInputVal] = useState(value);
  const [suggestions, setSuggestions] = useState<FuseResult<SearchSuggestion>[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync external value (e.g. cleared from outside)
  useEffect(() => {
    if (!value) setInputVal('');
  }, [value]);

  // Fetch suggestion corpus once & build Fuse index
  useEffect(() => {
    if (fuseInstance) return;
    setIsLoading(true);
    fetch('/api/cars/suggestions')
      .then((r) => r.json())
      .then((data) => {
        cachedSuggestions = data.suggestions as SearchSuggestion[];
        fuseInstance = new Fuse(cachedSuggestions, {
          keys: [
            { name: 'label',       weight: 0.6 },
            { name: 'subLabel',    weight: 0.25 },
            { name: 'searchValue', weight: 0.15 },
          ],
          threshold: 0.35,       // lower = stricter match
          includeScore: true,
          ignoreLocation: true,
          minMatchCharLength: 1,
        });
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const runSearch = useCallback((q: string) => {
    if (!fuseInstance || !q.trim()) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }
    const results = fuseInstance.search(q, { limit: 12 });
    setSuggestions(results);
    setIsOpen(results.length > 0);
    setActiveIndex(-1);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setInputVal(v);
    runSearch(v);
    // Debounced API search
    onChange(v);
  };

  const handleSelect = (item: SearchSuggestion) => {
    setInputVal(item.label);
    setSuggestions([]);
    setIsOpen(false);
    onChange(item.searchValue);
    inputRef.current?.blur();
  };

  const handleClear = () => {
    setInputVal('');
    setSuggestions([]);
    setIsOpen(false);
    onChange('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex].item);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  // Close when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        !inputRef.current?.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Highlight matched characters in text
  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return <span>{text}</span>;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
      <>
        {parts.map((part, i) =>
          regex.test(part) ? (
            <mark key={i} className="bg-blue-100 text-blue-800 rounded px-0.5 font-semibold not-italic">
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </>
    );
  };

  return (
    <div className="relative">
      {/* Input */}
      <div className="relative">
        {isLoading ? (
          <Loader2 className="w-4 h-4 text-blue-500 animate-spin absolute left-3 top-1/2 -translate-y-1/2" />
        ) : (
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          ref={inputRef}
          type="text"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder ?? 'BMW M3, Model S, Mustang...'}
          value={inputVal}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => inputVal && suggestions.length > 0 && setIsOpen(true)}
          className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
        />
        {inputVal && (
          <button
            onClick={handleClear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            tabIndex={-1}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
        >
          <div className="py-1.5 max-h-72 overflow-y-auto">
            {/* Group by type */}
            {(['brand', 'model', 'trim'] as const).map((type) => {
              const group = suggestions.filter((s) => s.item.type === type);
              if (group.length === 0) return null;
              const meta = TYPE_META[type];
              const Icon = meta.icon;
              return (
                <div key={type}>
                  {/* Group header */}
                  <div className={`px-3 py-1 flex items-center gap-1.5 ${meta.bg} border-b border-slate-100`}>
                    <Icon className={`w-3 h-3 ${meta.color}`} />
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>

                  {/* Items */}
                  {group.map((result, _) => {
                    const globalIdx = suggestions.indexOf(result);
                    const isActive = activeIndex === globalIdx;
                    return (
                      <button
                        key={result.item.searchValue + globalIdx}
                        onMouseDown={(e) => {
                          e.preventDefault(); // keep focus on input
                          handleSelect(result.item);
                        }}
                        onMouseEnter={() => setActiveIndex(globalIdx)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer ${
                          isActive ? 'bg-blue-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {highlightMatch(result.item.label, inputVal)}
                          </span>
                          {result.item.subLabel && (
                            <span className="text-[10px] text-slate-500 truncate font-mono">
                              {result.item.subLabel}
                            </span>
                          )}
                        </div>
                        {result.score !== undefined && (
                          <span className="ml-2 shrink-0 text-[9px] font-mono text-slate-300">
                            {Math.round((1 - result.score) * 100)}%
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Footer hint */}
          <div className="px-3 py-1.5 border-t border-slate-100 bg-slate-50 flex items-center gap-2 text-[10px] text-slate-400 font-mono">
            <kbd className="px-1 py-0.5 rounded border border-slate-200 bg-white text-[9px]">↑↓</kbd> navigate
            <kbd className="px-1 py-0.5 rounded border border-slate-200 bg-white text-[9px]">↵</kbd> select
            <kbd className="px-1 py-0.5 rounded border border-slate-200 bg-white text-[9px]">Esc</kbd> close
          </div>
        </div>
      )}
    </div>
  );
}
