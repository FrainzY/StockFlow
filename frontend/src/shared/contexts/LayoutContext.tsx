import {
    createContext,
    useContext,
    useState,
    type ReactNode,
} from "react";

interface LayoutContextType {
    isSidebarOpen: boolean;
    openSidebar: () => void;
    closeSidebar: () => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(
    undefined,
);

export const LayoutProvider = ({
    children,
}: {
    children: ReactNode;
}) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const openSidebar = () => setIsSidebarOpen(true);
    const closeSidebar = () => setIsSidebarOpen(false);

    return (
        <LayoutContext.Provider
            value={{
                isSidebarOpen,
                openSidebar,
                closeSidebar,
            }}
        >
            {children}
        </LayoutContext.Provider>
    );
};

export const useLayout = () => {
    const context = useContext(LayoutContext);

    if (!context) {
        throw new Error(
            "useLayout harus digunakan di dalam LayoutProvider",
        );
    }

    return context;
};
