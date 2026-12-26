import { createContext } from "react";

export interface LayoutContextType {
    isSidebarOpen: boolean;
    openSidebar: () => void;
    closeSidebar: () => void;
}

export const LayoutContext = createContext<LayoutContextType | undefined>(
    undefined,
);