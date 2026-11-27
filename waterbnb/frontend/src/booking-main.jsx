
import React from "react";
import { createRoot } from "react-dom/client";

import Booking from "./booking/Booking";
import "./booking/Booking.css";

const mountElement = document.getElementById("waterbnb-booking-react");

if (mountElement) {
    createRoot(mountElement).render(
        <React.StrictMode>
            <Booking />
        </React.StrictMode>
    );
}
