import React from "react";
import { createRoot } from "react-dom/client";
import UserDashboard from "./user/UserDashboard";

const rootElement = document.getElementById("root");

if (rootElement) {
    createRoot(rootElement).render(
        <React.StrictMode>
            <UserDashboard />
        </React.StrictMode>
    );
}
