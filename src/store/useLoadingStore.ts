import { create } from 'zustand';

interface LoadingState {
  isModelLoaded: boolean;
  isHDRILoaded: boolean;
  isPreloaderDone: boolean;
  setModelLoaded: (loaded: boolean) => void;
  setHDRILoaded: (loaded: boolean) => void;
  setPreloaderDone: (done: boolean) => void;
}

export const useLoadingStore = create<LoadingState>((set) => ({
  isModelLoaded: false,
  isHDRILoaded: false,
  isPreloaderDone: false,
  setModelLoaded: (isModelLoaded) => set({ isModelLoaded }),
  setHDRILoaded: (isHDRILoaded) => set({ isHDRILoaded }),
  setPreloaderDone: (isPreloaderDone) => set({ isPreloaderDone }),
}));
