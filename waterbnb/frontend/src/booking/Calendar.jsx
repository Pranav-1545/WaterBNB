
import React from "react";
import "./Calendar.css";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export default function Calendar({
    currentMonth,
    setCurrentMonth,
    checkIn,
    checkOut,
    setCheckIn,
    setCheckOut,
}) {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const offset = (firstDay.getDay() + 6) % 7;

    const days = [];

    for (let i = 0; i < offset; i++) {
        days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
        days.push(new Date(year, month, day));
    }

    const previousMonth = () => {
        setCurrentMonth(new Date(year, month - 1, 1));
    };

    const nextMonth = () => {
        setCurrentMonth(new Date(year, month + 1, 1));
    };

    const isInsideRange = (date) => {
        if (!checkIn || !checkOut || !date) return false;

        const current = dateKey(date);
        return current > checkIn && current < checkOut;
    };

    const isUnavailable = (date) => {
        if (!date) return false;

        const key = dateKey(date);

        // Existing bookings occupy time intervals, not entire dates.
        // Time-level availability is handled by the booking time picker.
        if (date < today) return true;

        return false;
    };

    const handleDateClick = (date) => {
        if (!date || isUnavailable(date)) return;

        const selected = dateKey(date);

        if (!checkIn || checkOut || selected < checkIn) {
    setCheckIn(selected);
    setCheckOut("");
    return;
}

setCheckOut(selected);
    };

    const getClassName = (date) => {
        if (!date) return "booking-calendar-empty";

        const key = dateKey(date);

        const classes = ["booking-calendar-day"];

        if (isUnavailable(date)) {
            classes.push("booking-calendar-unavailable");
        }

        if (key === checkIn) {
            classes.push("booking-calendar-checkin");
        }

        if (key === checkOut) {
            classes.push("booking-calendar-checkout");
        }

        if (isInsideRange(date)) {
            classes.push("booking-calendar-range");
        }

        return classes.join(" ");
    };

    return (
        <div className="booking-calendar">
            <div className="booking-calendar-header">
                <button
                    type="button"
                    className="booking-calendar-nav"
                    onClick={previousMonth}
                >
                    ‹
                </button>

                <div className="booking-calendar-month">
                    {currentMonth.toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                    })}
                </div>

                <button
                    type="button"
                    className="booking-calendar-nav"
                    onClick={nextMonth}
                >
                    ›
                </button>
            </div>

            <div className="booking-calendar-grid">
                {WEEKDAYS.map((weekday) => (
    <div
        key={weekday}
        className="booking-calendar-weekday"
    >
        {weekday}
    </div>
))}

                {days.map((date, index) => (
                    <button
                        key={date ? dateKey(date) : `empty-${index}`}
                        type="button"
                        className={getClassName(date)}
                        disabled={!date || isUnavailable(date)}
                        onClick={() => handleDateClick(date)}
                    >
                        {date?.getDate() ?? ""}
                    </button>
                ))}
            </div>

            <div className="booking-calendar-legend">
                <span>
                    <i className="legend-available" />
                    Select a date
                </span>

                <span>
                    <i className="legend-booked" />
                    Past date
                </span>
            </div>
        </div>
    );
}
