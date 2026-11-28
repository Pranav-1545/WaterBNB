import React, { useEffect, useMemo, useState } from "react";
import Calendar from "./Calendar";
import NearbyPlacesMap from "../components/nearby-places/NearbyPlacesMap";
import "./Booking.css";

const PROPERTY_API =
    "waterbnb.waterbnb.doctype.booking.booking.get_public_property_details";

const AVAILABILITY_API =
    "waterbnb.waterbnb.doctype.booking.booking.get_property_availability";

function getURLParams() {
    return new URLSearchParams(window.location.search);
}

function getPropertyIdentifier() {
    const params = getURLParams();

    return (
        params.get("property") ||
        params.get("route") ||
        params.get("property_name") ||
        ""
    );
}

function parseDate(value) {
    if (!value) return null;

    const date = new Date(`${value}T00:00:00`);

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateKey(date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");
}

function calculateNights(checkIn, checkOut) {
    if (!checkIn || !checkOut) return 0;

    const start = parseDate(checkIn);
    const end = parseDate(checkOut);

    if (!start || !end) return 0;

    return Math.round((end - start) / 86400000);
}

function getInitialCheckIn() {
    const value = getURLParams().get("check_in");
    return parseDate(value) ? value : "";
}

function getInitialCheckOut() {
    const value = getURLParams().get("check_out");
    return parseDate(value) ? value : "";
}

function getInitialMonth() {
    const checkIn = getInitialCheckIn();

    if (checkIn) {
        const date = parseDate(checkIn);
        return new Date(date.getFullYear(), date.getMonth(), 1);
    }

    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
}

function callFrappe(method, args = {}) {
    return new Promise((resolve, reject) => {
        if (!window.frappe?.call) {
            reject(new Error("Frappe is unavailable."));
            return;
        }

        frappe.call({
            method,
            args,

            callback(response) {
                resolve(response.message);
            },

            error(error) {
                reject(error);
            },
        });
    });
}


function getBookingTime(date, value, fallback) {
    const parseTime = (input) => {
        const match = String(input || "").trim().match(
            /^(\d{1,2}):(\d{2})(?::\d{2})?$/
        );

        if (!match) return null;

        const hour = Number(match[1]);
        const minute = Number(match[2]);

        if (hour > 23 || minute > 59) return null;

        return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    };

    const time = parseTime(value) || parseTime(fallback);

    if (!date || !time) return NaN;

    return new Date(`${date}T${time}:00`).getTime();
}

function hasApprovedBookingConflict(checkIn, checkInTime, checkOut, checkOutTime, bookings) {
    if (!checkIn || !checkOut) return false;

    const start = getBookingTime(checkIn, checkInTime, "09:00");
    const end = getBookingTime(checkOut, checkOutTime, "10:00");

    if (end <= start) return false;

    return bookings.some((booking) => {
        if (booking.status !== "Approved") return false;
        if (!booking.check_in || !booking.check_out) return false;

        const existingStart = getBookingTime(
            booking.check_in, booking.check_in_time, "15:00"
        );
        const existingEnd = getBookingTime(
            booking.check_out, booking.check_out_time, "11:00"
        );

        return start < existingEnd + 30 * 60 * 1000 && end > existingStart;
    });
}

function formatTimeLabel(value, fallback = "15:00") {
    const raw = String(value || fallback).trim();
    const match = raw.match(/^(\d{1,2}):(\d{2})/);

    if (!match) {
        return formatTimeLabel(fallback === value ? "15:00" : fallback);
    }

    const hour = Number(match[1]);
    const minute = Number(match[2]);

    if (hour > 23 || minute > 59) {
        return formatTimeLabel(fallback);
    }

    const suffix = hour >= 12 ? "PM" : "AM";
    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

const TIME_HOURS = Array.from({ length: 12 }, (_, i) =>
    String(i + 1).padStart(2, "0")
);

const TIME_MINUTES = ["00", "15", "30", "45"];

function getTimeParts(value) {
    const raw = String(value || "15:00").trim();
    const match = raw.match(/^(\d{1,2}):(\d{2})$/);

    let hour = match ? Number(match[1]) : 15;
    let minute = match ? Number(match[2]) : 0;

    if (hour > 23 || minute > 59) {
        hour = 15;
        minute = 0;
    }

    return {
        hour: String(hour % 12 || 12).padStart(2, "0"),
        minute: String(minute).padStart(2, "0"),
        period: hour >= 12 ? "PM" : "AM",
    };
}

function updateTimePart(currentValue, part, nextValue) {
    const parts = getTimeParts(currentValue);

    const next = {
        ...parts,
        [part]: nextValue,
    };

    let hour = Number(next.hour) % 12;

    if (next.period === "PM") {
        hour += 12;
    }

    return `${String(hour).padStart(2, "0")}:${next.minute}`;
}

function TimeInput({ label, value, onChange }) {
    const initial = getTimeParts(value);
    const [hour, setHour] = useState(initial.hour);
    const [minute, setMinute] = useState(initial.minute);
    const [period, setPeriod] = useState(initial.period);

    useEffect(() => {
        const parts = getTimeParts(value);
        setHour(parts.hour);
        setMinute(parts.minute);
        setPeriod(parts.period);
    }, [value]);

    const commit = (nextHour, nextMinute, nextPeriod) => {
        const h = Number(nextHour);
        const m = Number(nextMinute);

        if (!Number.isInteger(h) || h < 1 || h > 12) return;
        if (!Number.isInteger(m) || m < 0 || m > 59) return;

        let hour24 = h % 12;
        if (nextPeriod === "PM") hour24 += 12;

        onChange(
            `${String(hour24).padStart(2, "0")}:${String(m).padStart(2, "0")}`
        );
    };

    const handleDigits = (nextValue, setter) => {
        if (/^\d{0,2}$/.test(nextValue)) {
            setter(nextValue);
        }
    };

    return (
        <div className="booking-time-select-group">
            <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label={`${label} hour`}
                className="booking-time-input"
                placeholder="HH"
                value={hour}
                onChange={(e) => handleDigits(e.target.value, setHour)}
                onBlur={() => commit(hour, minute, period)}
            />

            <span className="booking-time-separator">:</span>

            <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label={`${label} minute`}
                className="booking-time-input"
                placeholder="MM"
                value={minute}
                onChange={(e) => handleDigits(e.target.value, setMinute)}
                onBlur={() => commit(hour, minute, period)}
            />

            <select
                aria-label={`${label} AM or PM`}
                className="booking-time-input"
                value={period}
                onChange={(e) => {
                    setPeriod(e.target.value);
                    commit(hour, minute, e.target.value);
                }}
            >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
            </select>
        </div>
    );
}

function getBlockedTimesForDate(date, bookings) {
    if (!date) return [];

    const dayStart = new Date(`${date}T00:00:00`).getTime();
    const dayEnd = dayStart + 86400000;

    return bookings
        .filter((booking) => booking.status === "Approved")
        .map((booking) => {
            if (!booking.check_in || !booking.check_out) return null;

            const start = getBookingTime(
                booking.check_in, booking.check_in_time, "15:00"
            );
            const end = getBookingTime(
                booking.check_out, booking.check_out_time, "11:00"
            );

            // Include the 30-minute maintenance buffer after checkout.
            const blockedEnd = end + 30 * 60 * 1000;

            if (start >= dayEnd || blockedEnd <= dayStart) return null;

            const clippedStart = Math.max(start, dayStart);
            const clippedEnd = Math.min(blockedEnd, dayEnd);

            return `${formatTimeLabel(new Date(clippedStart).toTimeString().slice(0, 5))} – ${formatTimeLabel(new Date(clippedEnd).toTimeString().slice(0, 5))}`;
        })
        .filter(Boolean);
}

export default function Booking() {
    const [property, setProperty] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [currentMonth, setCurrentMonth] = useState(getInitialMonth);

    const [checkIn, setCheckIn] = useState(getInitialCheckIn);
    const [checkOut, setCheckOut] = useState(getInitialCheckOut);

    const [checkInTime, setCheckInTime] = useState("09:00");
    const [checkOutTime, setCheckOutTime] = useState("10:00");

    const [guests, setGuests] = useState(1);
    const [specialRequests, setSpecialRequests] = useState("");

    const [availabilityBookings, setAvailabilityBookings] = useState([]);

    const [submitting, setSubmitting] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(false);

    const nights = calculateNights(checkIn, checkOut);

    const pricePerNight = Number(property?.price_per_night || 0);
    const hourlyRate = pricePerNight / 12;

    // Calculate actual elapsed time across dates, including overnight stays.
    const bookingStart = checkIn
        ? getBookingTime(checkIn, checkInTime, "09:00")
        : null;

    const bookingEnd = checkOut
        ? getBookingTime(checkOut, checkOutTime, "10:00")
        : null;

    const durationMinutes =
        bookingStart !== null && bookingEnd !== null
            ? (bookingEnd - bookingStart) / 60000
            : 0;

    const durationHours = durationMinutes / 60;

    const total = durationMinutes >= 60
        ? Number((hourlyRate * durationHours).toFixed(2))
        : 0;

    const hasBookingConflict = hasApprovedBookingConflict(
        checkIn,
        checkInTime,
        checkOut,
        checkOutTime,
        availabilityBookings
    );

    // --------------------------------------------------
    // PROPERTY + AVAILABILITY PREFILL
    // --------------------------------------------------

    useEffect(() => {
        let cancelled = false;

        async function loadBookingData() {
            const identifier = getPropertyIdentifier();

            if (!identifier) {
                setError("No property was specified.");
                setLoading(false);
                return;
            }

            try {
                const propertyData = await callFrappe(
                    PROPERTY_API,
                    {
                        route: identifier,
                    }
                );

                if (!propertyData) {
                    throw new Error("Unable to load this property.");
                }

                if (cancelled) return;

                setProperty(propertyData);

                // Ensure guest count does not exceed property capacity.
                const maximum = Number(
                    propertyData.maximum_capacity || 1
                );

                setGuests((current) =>
                    Math.max(1, Math.min(current, maximum))
                );

                // --------------------------------------------------
                // AVAILABILITY
                // --------------------------------------------------

                const bookings = await callFrappe(
                    AVAILABILITY_API,
                    {
                        property: propertyData.name,
                    }
                );

                if (cancelled) return;

                // Keep exact approved booking intervals for time-level checks.
                setAvailabilityBookings(bookings || []);
            } catch (err) {
                console.error("WaterBNB booking prefill failed:", err);

                if (!cancelled) {
                    setError(
                        err.message || "Unable to load this property."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadBookingData();

        return () => {
            cancelled = true;
        };
    }, []);

    // --------------------------------------------------
    // VALIDATION
    // --------------------------------------------------

    const canBook = useMemo(() => {
        const validDates = checkIn && checkOut && nights >= 0;
        const validDuration = durationMinutes >= 60;

        return (
            property &&
            validDates &&
            validDuration &&
            !hasBookingConflict &&
            guests > 0 &&
            guests <= Number(property.maximum_capacity || 1)
        );
    }, [
        property,
        checkIn,
        checkOut,
        nights,
        durationMinutes,
        hasBookingConflict,
        guests,
    ]);

    // --------------------------------------------------
    // GUESTS
    // --------------------------------------------------

    const handleGuests = (change) => {
        const maximum = Number(property?.maximum_capacity || 1);

        setGuests((current) => {
            const next = current + change;
            return Math.max(1, Math.min(maximum, next));
        });
    };

    // --------------------------------------------------
    // DATES
    // --------------------------------------------------

    const clearDates = () => {
        setCheckIn("");
        setCheckOut("");
    };

    // --------------------------------------------------
    // BOOKING SUBMISSION
    // --------------------------------------------------

    const submitBooking = async () => {
        if (!canBook || submitting) return;

        const bridge = window.waterbnbBookingBridge;

        if (!bridge) {
            setError("Booking system is unavailable. Please refresh.");
            return;
        }

        setSubmitting(true);
        setError("");

        try {
            const currentCustomer =
                bridge.getValue("customer") ||
                window.frappe?.session?.user ||
                "";

            // Sync React values to the original Frappe Web Form.
            await bridge.setFields({
                property: property.name,
                number_of_guests: guests,
                check_in: checkIn,
                check_out: checkOut,
                check_in_time: `${checkInTime}:00`,
                check_out_time: `${checkOutTime}:00`,
                price_per_night: pricePerNight,
                total_amount: total,
                special_requests: specialRequests,
                customer: currentCustomer,
            });

            // React listens for Frappe confirming the successful save.
            bridge.onSuccess = () => {
                console.log("React received booking success");
                setSubmitting(false);
                setBookingSuccess(true);
            };

            // Trigger the original Frappe Web Form save.
            const submitted = bridge.submit();

            if (!submitted) {
                throw new Error(
                    "Could not submit your booking request."
                );
            }
        } catch (err) {
            console.error("WaterBNB booking submission failed:", err);

            setError(
                err.message || "Something went wrong. Please try again."
            );

            setSubmitting(false);
        }
    };

    // --------------------------------------------------
    // LOADING
    // --------------------------------------------------

    if (loading) {
        return (
            <div className="booking-loading">
                <div className="booking-loader" />
                <p>Preparing your stay...</p>
            </div>
        );
    }

    // --------------------------------------------------
    // ERROR
    // --------------------------------------------------

    if (error && !property) {
        return (
            <div className="booking-error">
                <h2>We couldn't load this stay</h2>
                <p>{error}</p>
            </div>
        );
    }

    if (!property) return null;

    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (
        <div className="booking-page">
            <div className="booking-container">
                <header className="booking-heading">
                    <div>
                        <p className="booking-eyebrow">
                            YOUR NEXT STAY
                        </p>

                        <h1>Reserve your stay</h1>

                        <p className="booking-subtitle">
                            A few details and you're ready to go.
                        </p>
                    </div>
                </header>

                <div className="booking-layout">
                    <main className="booking-main">
                        {/* PROPERTY */}

<section className="booking-property">
    {property.cover_image ? (
        <img
            src={property.cover_image}
            alt={property.listing_title || "Property"}
            className="booking-property-image"
        />
    ) : (
        <div className="booking-property-image-placeholder">
            <span>⌂</span>
        </div>
    )}

    <div className="booking-property-details">
        <h2>
            {property.listing_title ||
                property.title ||
                property.property_name ||
                "Your selected stay"}
        </h2>

        <p>
            {property.city || "Hyderabad"}
        </p>
    </div>
</section>


                    {/* CALENDAR */}

<section className="booking-section">
    <Calendar
        currentMonth={currentMonth}
        setCurrentMonth={setCurrentMonth}
        checkIn={checkIn}
        checkOut={checkOut}
        setCheckIn={setCheckIn}
        setCheckOut={setCheckOut}
    />

    {checkIn && !checkOut && (
        <p className="booking-same-day-hint">
            <strong>Booking for one day?</strong>
            {" "}Click the selected date again to choose it as your checkout date.
        </p>
    )}
</section>

                        {/* SIMPLE CHECK-IN / CHECK-OUT TIMES */}

                        {checkIn && (
                            <section className="booking-section">
                                <div className="booking-section-heading">
                                    <div>
                                        <h2>Choose your times</h2>
                                        <p>
                                            Select when you arrive and when you leave.
                                        </p>
                                    </div>
                                </div>

                                <div className="booking-time-fields">
                                    {[
                                        {
                                            id: "checkInTime",
                                            label: "Check-in time",
                                            value: checkInTime,
                                            setter: setCheckInTime,
                                        },
                                        {
                                            id: "checkOutTime",
                                            label: "Check-out time",
                                            value: checkOutTime,
                                            setter: setCheckOutTime,
                                        },
                                    ].map((field) => {
                                        const parts = getTimeParts(field.value);

                                        return (
                                            <div className="booking-time-field" key={field.id}>
                                                <label>{field.label}</label>

                                                <TimeInput
                                                    label={field.label}
                                                    value={field.value}
                                                    onChange={field.setter}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>

                                {checkIn && (
                                    <div className="booking-blocked-times">
                                        <strong>Existing confirmed bookings</strong>
                                        {getBlockedTimesForDate(checkIn, availabilityBookings).length ? (
                                            getBlockedTimesForDate(checkIn, availabilityBookings).map((range) => (
                                                <span key={range}>{range}</span>
                                            ))
                                        ) : (
                                            <span>No confirmed bookings on check-in date.</span>
                                        )}
                                    </div>
                                )}

                                {checkOut && checkOut !== checkIn && (
                                    <div className="booking-blocked-times">
                                        <strong>Checkout date availability</strong>
                                        {getBlockedTimesForDate(checkOut, availabilityBookings).length ? (
                                            getBlockedTimesForDate(checkOut, availabilityBookings).map((range) => (
                                                <span key={range}>{range}</span>
                                            ))
                                        ) : (
                                            <span>No confirmed bookings on checkout date.</span>
                                        )}
                                    </div>
                                )}

                                {checkIn && checkOut && durationMinutes < 60 && (
                                    <p className="booking-time-warning">
                                        Bookings require a minimum duration of 1 hour.
                                    </p>
                                )}

                                {hasBookingConflict && (
                                    <p className="booking-time-warning">
                                        These times overlap an existing confirmed booking. Please choose another time.
                                    </p>
                                )}
                            </section>
                        )}

                        {/* GUESTS */}

                        <section className="booking-section">
                            <div className="booking-section-heading">
                                <div>
                                    <h2>Guests</h2>
                                    <p>Who will be staying?</p>
                                </div>
                            </div>

                            <div className="booking-guests">
                                <div>
                                    <span>
                                        Maximum{" "}
                                        {property.maximum_capacity || 1}{" "}
                                        guests
                                    </span>
                                </div>

                                <div className="booking-guest-controls">
                                    <button
                                        type="button"
                                        onClick={() => handleGuests(-1)}
                                        disabled={guests <= 1}
                                    >
                                        −
                                    </button>

                                    <span>{guests}</span>

                                    <button
                                        type="button"
                                        onClick={() => handleGuests(1)}
                                        disabled={
                                            guests >=
                                            Number(
                                                property.maximum_capacity || 1
                                            )
                                        }
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </section>

                        {/* SPECIAL REQUESTS */}

                        <section className="booking-section">
                            <div className="booking-section-heading">
                                <div>
                                    <h2>Anything else?</h2>
                                    <p>
                                        Optional requests for your host
                                    </p>
                                </div>
                            </div>

                            <textarea
                                className="booking-requests"
                                value={specialRequests}
                                onChange={(event) =>
                                    setSpecialRequests(event.target.value)
                                }
                                placeholder="Tell your host anything they should know..."
                                rows={4}
                            />

                            <div id="nearby-search-slot" />
                        </section>

                        <NearbyPlacesMap property={property} />
                    </main>

            {/* PRICE SUMMARY */}

            <aside className="booking-sidebar">
                <div className="booking-price-card">
                    <div className="booking-price-header">
                        <div>
                            <span className="booking-price-label">
                                PRICE PER NIGHT
                            </span>

                            <h2>
                                ₹{pricePerNight.toLocaleString("en-IN")}
                            </h2>
                        </div>
                    </div>

                    <div className="booking-price-divider" />

                    <div className="booking-price-row">
                        <span>
                            {durationMinutes >= 60
                                ? `${Number(durationHours.toFixed(2))} hours × ₹${hourlyRate.toLocaleString("en-IN", { maximumFractionDigits: 2 })}/hour`
                                : "Select a valid booking duration"}
                        </span>

                        <strong>
                            ₹{total.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </strong>
                    </div>

                    <div className="booking-price-row">
                        <span>Guests</span>
                        <strong>{guests}</strong>
                    </div>

                    <div className="booking-price-divider" />

                    <div className="booking-total">
                        <span>Total</span>
                        <strong>
                            ₹{total.toLocaleString("en-IN")}
                        </strong>
                    </div>

                    <button
                        type="button"
                        className="booking-submit"
                        disabled={!canBook || submitting}
                        onClick={submitBooking}
                    >
                        {submitting
                            ? "Processing..."
                            : "Request to book"}
                    </button>

                    <p className="booking-no-charge">
                        {checkIn && checkOut
                            ? `${nights} night${nights !== 1 ? "s" : ""} selected`
                            : "Select your dates to continue"}
                    </p>

                    {error && property && (
                        <p className="booking-inline-error">
                            {error}
                        </p>
                    )}
                </div>

                <div className="booking-help">
                    <div className="booking-help-icon">?</div>

                    <div>
                        <strong>Need help?</strong>
                        <p>
                            Contact your host for questions about your stay.
                        </p>
                    </div>
                </div>
            </aside>
                </div>
            </div>
{bookingSuccess && (
    <div
        role="dialog"
        aria-modal="true"
        style={{
            position: "fixed",
            inset: 0,
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            background: "rgba(0,0,0,.78)",
            backdropFilter: "blur(8px)",
        }}
    >
        <div
            style={{
                width: "100%",
                maxWidth: 460,
                padding: 30,
                borderRadius: 24,
                background: "#1B2220",
                color: "#E5ECE9",
                border: "1px solid rgba(33,168,137,.18)",
                boxShadow: "0 24px 80px rgba(0,0,0,.5)",
            }}
        >
            <div style={{ textAlign: "center" }}>
                <div
                    style={{
                        width: 64,
                        height: 64,
                        margin: "0 auto 20px",
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        background: "rgba(33,168,137,.14)",
                        border: "1px solid rgba(33,168,137,.25)",
                        color: "#21A889",
                        fontSize: 30,
                    }}
                >
                    ✓
                </div>

                <p
                    style={{
                        color: "#21A889",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: 2,
                        marginBottom: 12,
                    }}
                >
                    BOOKING REQUEST
                </p>

                <h2
                    style={{
                        color: "#E5ECE9",
                        fontSize: 28,
                        margin: "0 0 12px",
                    }}
                >
                    You're all set!
                </h2>

                <p
                    style={{
                        color: "#96A39E",
                        fontSize: 14,
                        lineHeight: 1.7,
                        marginBottom: 24,
                    }}
                >
                    Your booking request has been submitted successfully.
                    Your host will review it shortly.
                </p>
            </div>

            <div
                style={{
                    padding: 18,
                    background: "#242D2A",
                    borderRadius: 16,
                    border: "1px solid rgba(255,255,255,.04)",
                }}
            >
                <p style={{ color: "#96A39E", margin: "0 0 14px" }}>
                    Property:{" "}
                    <strong style={{ color: "#E5ECE9" }}>
                        {property.listing_title || property.title || property.property_name}
                    </strong>
                </p>

                <p style={{ color: "#96A39E", margin: "0 0 14px" }}>
                    Check-in:{" "}
                    <strong style={{ color: "#E5ECE9" }}>{checkIn}</strong>
                </p>

                <p style={{ color: "#96A39E", margin: "0 0 14px" }}>
                    Check-out:{" "}
                    <strong style={{ color: "#E5ECE9" }}>{checkOut}</strong>
                </p>

                <p style={{ color: "#96A39E", margin: "0 0 14px" }}>
                    Guests:{" "}
                    <strong style={{ color: "#E5ECE9" }}>{guests}</strong>
                </p>

                <div
                    style={{
                        borderTop: "1px solid rgba(255,255,255,.08)",
                        paddingTop: 14,
                        marginTop: 4,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <span style={{ color: "#96A39E" }}>Total</span>
                    <strong style={{ color: "#21A889", fontSize: 20 }}>
                        ₹{total.toLocaleString("en-IN")}
                    </strong>
                </div>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        window.location.href = "/properties";
                    }}
                    style={{
                        width: "100%",
                        marginTop: 22,
                        padding: 15,
                        border: "1px solid rgba(33,168,137,.25)",
                        borderRadius: 12,
                        background: "#21A889",
                        color: "#071C16",
                        fontWeight: 700,
                        fontSize: 15,
                        cursor: "pointer",
                        transition: "all .2s",
                    }}
                >
                    Explore more stays →
                </button>
            </div>
    </div>
)}

        </div>
    );
}