import { useState, type ReactNode } from "react";

import { LayoutContext } from "./layout-context";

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
