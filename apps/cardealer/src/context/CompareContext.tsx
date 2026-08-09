'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { CarTrim } from '@/types/car';

interface CompareContextType {
  compareCars: CarTrim[];
  addToCompare: (car: CarTrim) => boolean;
  removeFromCompare: (carId: number) => void;
  clearCompare: () => void;
  isInCompare: (carId: number) => boolean;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
}

const CompareContext = createContext<CompareContextType | undefined>(undefined);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [compareCars, setCompareCars] = useState<CarTrim[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Load compare from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('cardealer_compare');
      if (stored) {
        setCompareCars(JSON.parse(stored));
      }
    } catch (_) {}
  }, []);

  const saveToStorage = (cars: CarTrim[]) => {
    try {
      localStorage.setItem('cardealer_compare', JSON.stringify(cars));
    } catch (_) {}
  };

  const addToCompare = (car: CarTrim) => {
    if (compareCars.some((c) => c.id === car.id)) {
      return false;
    }
    if (compareCars.length >= 4) {
      alert('You can compare up to 4 vehicles simultaneously.');
      return false;
    }
    const updated = [...compareCars, car];
    setCompareCars(updated);
    saveToStorage(updated);
    setIsDrawerOpen(true);
    return true;
  };

  const removeFromCompare = (carId: number) => {
    const updated = compareCars.filter((c) => c.id !== carId);
    setCompareCars(updated);
    saveToStorage(updated);
    if (updated.length === 0) {
      setIsDrawerOpen(false);
    }
  };

  const clearCompare = () => {
    setCompareCars([]);
    saveToStorage([]);
    setIsDrawerOpen(false);
  };

  const isInCompare = (carId: number) => {
    return compareCars.some((c) => c.id === carId);
  };

  return (
    <CompareContext.Provider
      value={{
        compareCars,
        addToCompare,
        removeFromCompare,
        clearCompare,
        isInCompare,
        isDrawerOpen,
        setIsDrawerOpen,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return context;
}
