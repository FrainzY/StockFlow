import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";

import { ToastProvider } from "../../shared/contexts/ToastContext";
import ToastContainer from "../../shared/components/ToastContainer";
import { LayoutProvider } from "../../shared/contexts/LayoutContext";

const MainLayout = () => {
    return (
        <ToastProvider>
            <LayoutProvider>
                <div className="flex h-dvh overflow-hidden bg-slate-50">
                    <Sidebar />

                    <div className="flex min-w-0 flex-1 flex-col">
                        <Header />

                        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <Outlet />
                        </main>
                    </div>
                </div>

                <ToastContainer />
            </LayoutProvider>
        </ToastProvider>
    );
};

export default MainLayout;
