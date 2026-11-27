import React from "react";
import { createRoot } from "react-dom/client";
import Properties from "./Properties";
import "./Properties.css";

createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <Properties />
    </React.StrictMode>
);