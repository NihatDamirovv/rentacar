import { create } from "zustand";
import type { FleetCar } from "@/lib/fleet-data";

interface RentState {
  /** The full live car object (DB-driven) — not just an id, so
      admin-added cars and live prices open the modal correctly. */
  car: FleetCar | null;
  open: (car: FleetCar) => void;
  close: () => void;
}

export const useRentStore = create<RentState>((set) => ({
  car: null,
  open: (car) => set({ car }),
  close: () => set({ car: null }),
}));
