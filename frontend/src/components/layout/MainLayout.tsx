import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";

import { ToastProvider } from "../../shared/contexts/ToastContext";
import ToastContainer from "../../shared/components/ToastContainer";

const MainLayout = () => {
    return (
        <ToastProvider>
            <div className="flex h-screen overflow-hidden bg-slate-50">
                {/* Sidebar */}
                <Sidebar />

                {/* Main Area */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <Header />

                    {/* Page Content */}
                    <main className="min-h-0 flex-1 overflow-y-auto p-8">
                        <Outlet />
                    </main>
                </div>
            </div>

            {/* Global Toast Notification */}
            <ToastContainer />
        </ToastProvider>
    );
};

export default MainLayout;