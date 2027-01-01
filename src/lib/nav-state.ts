// État ouvert/fermé des grands menus du panneau latéral : seul le clic de l'utilisateur les referme.
import { create } from "zustand"

const KEY = "inventra_nav_open"
const read = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") } catch { return {} } }
const write = (v: Record<string, boolean>) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* stockage indisponible */ } }

type NavOpen = { open: Record<string, boolean>; loaded: boolean; load: () => void; toggle: (id: string) => void; reveal: (id: string) => void }

export const useNavOpen = create<NavOpen>((set, get) => ({
  open: {}, loaded: false,
  load: () => { if (!get().loaded) set({ open: read(), loaded: true }) },
  toggle: (id) => { const open = { ...get().open, [id]: !get().open[id] }; write(open); set({ open }) },
  reveal: (id) => { if (get().open[id]) return; const open = { ...get().open, [id]: true }; write(open); set({ open }) },
}))
