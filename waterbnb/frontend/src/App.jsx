
import { useEffect, useMemo, useState } from "react";

import {
    LayoutDashboard,
    House,
    CalendarDays,
    ChartNoAxesCombined,
    Bell,
    Search,
    Menu,
    X,
    ArrowUpRight,
    IndianRupee,
    Users,
    Clock3,
    CheckCircle2,
    XCircle,
    Check,
    RefreshCw,
    MapPin,
    BedDouble,
    ChevronRight,
    Plus,
    AlertCircle,
    Plug,
    Star,
    Pencil,
    Save,
} from "lucide-react";

import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid
} from "recharts";

import "./App.css";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const API_METHOD =
    "waterbnb.waterbnb.doctype.booking.booking.";

const currency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Number(value || 0));

const dateLabel = (value) => {
    if (!value) return "—";

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

function formatBookingTime(value, fallback = "15:00") {
    const match = String(value || "").trim().match(/^(\d{1,2}):(\d{2})/);
    const fallbackMatch = String(fallback).match(/^(\d{1,2}):(\d{2})/);
    const selected = match || fallbackMatch;

    if (!selected) return "3:00 PM";

    const hour = Number(selected[1]);
    const minute = Number(selected[2]);

    if (hour > 23 || minute > 59) return "3:00 PM";

    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

// --------------------------------------------------
// FRAPPE API
// --------------------------------------------------

function frappeCall(method, args = {}) {
    return new Promise((resolve, reject) => {
        if (!window.frappe?.call) {
            reject(
                new Error(
                    "Frappe client unavailable. Open this dashboard through /host."
                )
            );
            return;
        }

        window.frappe.call({
            method: API_METHOD + method,
            args,

            callback: (response) => {
                resolve(response?.message);
            },

            error: (error) => {
                reject(error);
            }
        });
    });
}

// --------------------------------------------------
// NAVIGATION
// --------------------------------------------------

const navigation = [
    {
        id: "overview",
        label: "Overview",
        icon: LayoutDashboard
    },
    {
        id: "properties",
        label: "My properties",
        icon: House
    },
    {
        id: "bookings",
        label: "Bookings",
        icon: CalendarDays
    },
    {
        id: "reports",
        label: "Reports",
        icon: ChartNoAxesCombined
    },
    {
        id: "reviews",
        label: "Reviews",
        icon: Star
    },
];

// --------------------------------------------------
// STATUS BADGE
// --------------------------------------------------

function Status({ value }) {
    const normalized = String(value || "Unknown").toLowerCase();

    return (
        <span className={`status status-${normalized}`}>
            <span className="status-dot" />
            {value || "Unknown"}
        </span>
    );
}

// --------------------------------------------------
// STAT CARD
// --------------------------------------------------

function StatCard({
    title,
    value,
    detail,
    icon: Icon,
    accent
}) {
    return (
        <article className="stat-card">
            <div className="stat-top">
                <span className="stat-label">{title}</span>

                <span className={`stat-icon ${accent}`}>
                    <Icon size={19} />
                </span>
            </div>

            <div className="stat-value">{value}</div>

            <div className="stat-detail">{detail}</div>
        </article>
    );
}

// --------------------------------------------------
// EMPTY STATE
// --------------------------------------------------

function EmptyState({
    icon: Icon,
    title,
    description
}) {
    return (
        <div className="empty-state">
            <div className="empty-icon">
                <Icon size={25} />
            </div>

            <h3>{title}</h3>

            <p>{description}</p>
        </div>
    );
}

// --------------------------------------------------
// MAIN APPLICATION
// --------------------------------------------------


// --------------------------------------------------
// CONNECTED APPS
// --------------------------------------------------


function HostReviewsPage({ data, loading, error, period, onPeriodChange, onRefresh }) {
    const reviews = data?.reviews || [];

    const metrics = [
        { label: "Total reviews", value: data?.total_reviews ?? 0, detail: "Guest submissions" },
        { label: "Average rating", value: `${Number(data?.average_rating || 0).toFixed(1)} / 5`, detail: "Overall guest satisfaction" },
        { label: "Host rating", value: `${Number(data?.host_average || 0).toFixed(1)} / 5`, detail: "Your hosting" },
        { label: "Cleanliness", value: `${Number(data?.cleanliness_average || 0).toFixed(1)} / 5`, detail: "Property cleanliness" },
        { label: "Property condition", value: `${Number(data?.property_condition_average || 0).toFixed(1)} / 5`, detail: "Property condition" },
    ];

    const periods = [
        { id: "week", label: "This week" },
        { id: "month", label: "This month" },
        { id: "year", label: "This year" },
    ];

    return (
        <div className="host-reviews-page">
            <div className="welcome-row host-reviews-heading">
                <div>
                    <h2>Guest reviews</h2>
                    <p>Understand guest satisfaction across your properties.</p>
                    {data?.start_date && data?.end_date && (
                        <span className="host-reviews-date-range">
                            {dateLabel(data.start_date)} – {dateLabel(data.end_date)}
                        </span>
                    )}
                </div>
                <button className="secondary-button" onClick={onRefresh} disabled={loading}>
                    <RefreshCw size={16} /> Refresh
                </button>
            </div>

            <div className="host-reviews-toolbar">
                <div>
                    <strong>Review period</strong>
                    <span>Choose the time range for your insights</span>
                </div>
                <div className="host-review-periods">
                    {periods.map(item => (
                        <button
                            type="button"
                            key={item.id}
                            className={period === item.id ? "selected" : ""}
                            onClick={() => onPeriodChange(item.id)}
                            aria-pressed={period === item.id}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            {error && (
                <div className="error-panel">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            <section className="host-review-metrics">
                {metrics.map((metric, index) => (
                    <article className="host-review-metric-card" key={metric.label}>
                        <div className="host-review-metric-top">
                            <span>{metric.label}</span>
                            {index === 0 ? <MessageSquareIcon /> : <Star size={17} />}
                        </div>
                        <strong>{metric.value}</strong>
                        <small>{metric.detail}</small>
                    </article>
                ))}
            </section>

            <section className="panel host-review-feed">
                <div className="panel-heading">
                    <div>
                        <h3>Guest feedback</h3>
                        <p>{reviews.length} review{reviews.length === 1 ? "" : "s"} in the selected period</p>
                    </div>
                </div>

                {loading ? (
                    <div className="host-review-loading">
                        <RefreshCw size={20} className="spin" />
                        Loading reviews...
                    </div>
                ) : reviews.length === 0 ? (
                    <EmptyState
                        icon={Star}
                        title="No reviews in this period"
                        description="When guests submit reviews for your properties, they'll appear here."
                    />
                ) : (
                    <div className="host-review-list">
                        {reviews.map(review => (
                            <article className="host-review-card" key={review.name}>
                                <div className="host-review-card-heading">
                                    <div className="host-review-guest">
                                        <div className="host-review-avatar">
                                            {(review.customer || "G").charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <strong>{review.customer || "Guest"}</strong>
                                            <span>{review.property_title || review.property}</span>
                                        </div>
                                    </div>
                                    <div className="host-review-score">
                                        <Star size={15} fill="currentColor" />
                                        {Number(review.average_rating || 0).toFixed(1)}
                                    </div>
                                </div>

                                <div className="host-review-category-grid">
                                    <div><span>Host</span><strong>{review.host_rating}/5</strong></div>
                                    <div><span>Cleanliness</span><strong>{review.cleanliness_rating}/5</strong></div>
                                    <div><span>Property condition</span><strong>{review.property_condition_rating}/5</strong></div>
                                </div>

                                {review.review_text ? (
                                    <p className="host-review-comment">{review.review_text}</p>
                                ) : (
                                    <p className="host-review-no-comment">No written feedback provided.</p>
                                )}

                                <div className="host-review-footer">
                                    <span>Booking {review.booking}</span>
                                    <time>{dateLabel(review.review_date)}</time>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

function MessageSquareIcon() {
    return <Bell size={17} />;
}

function ConnectedAppsPage() {
    const [apps, setApps] = useState([]);
    const [properties, setProperties] = useState([]);
    const [mappings, setMappings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadConnectedApps() {
        setLoading(true);
        setError("");

        try {
            const call = (method) =>
                new Promise((resolve, reject) => {
                    if (!window.frappe?.call) {
                        reject(new Error("Frappe is unavailable."));
                        return;
                    }

                    window.frappe.call({
                        method: `waterbnb.api.connected_apps.${method}`,
                        callback: (r) => resolve(r?.message),
                        error: reject
                    });
                });

            const [appData, propertyData, mappingData] = await Promise.all([
                call("get_available_apps"),
                call("get_my_properties"),
                call("get_my_mappings")
            ]);

            setApps(Array.isArray(appData) ? appData : appData?.apps || []);
            setProperties(Array.isArray(propertyData) ? propertyData : propertyData?.properties || []);
            setMappings(Array.isArray(mappingData) ? mappingData : mappingData?.mappings || []);
        } catch (err) {
            console.error("Connected Apps loading error:", err);
            setError(err?.message || "Failed to load Connected Apps.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadConnectedApps();
    }, []);

    if (loading) {
        return (
            <div className="loading-state">
                <RefreshCw className="spin" size={24} />
                <p>Loading connected apps...</p>
            </div>
        );
    }

    return (
        <div className="connected-apps-page">
            <div className="connected-apps-header">
                <div>
                    <h2>Connected Apps</h2>
                    <p>Manage integrations with external platforms and channel managers.</p>
                </div>

                <button className="connected-apps-refresh" onClick={loadConnectedApps}>
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="connected-apps-error">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            <div className="connected-apps-stats">
                <div className="connected-apps-stat">
                    <span>Available integrations</span>
                    <strong>{apps.length}</strong>
                </div>
                <div className="connected-apps-stat">
                    <span>Your properties</span>
                    <strong>{properties.length}</strong>
                </div>
                <div className="connected-apps-stat">
                    <span>Active mappings</span>
                    <strong>{mappings.length}</strong>
                </div>
            </div>

            <div className="connected-apps-section">
                <h3>Available integrations</h3>

                {apps.length === 0 ? (
                    <div className="connected-apps-empty">
                        No integrations are currently available.
                    </div>
                ) : (
                    <div className="connected-apps-grid">
                        {apps.map((app, index) => {
                            const appId = app.app_id || app.name || `app-${index}`;
                            const appName = app.app_name || app.name || appId;
                            const connectedMappings = mappings.filter(
                                m => String(m.external_app) === String(appId)
                                    || String(m.external_app_name) === String(appName)
                            );

                            return (
                                <div className="connected-app-card" key={appId}>
                                    <div className="connected-app-card-top">
                                        <div className="connected-app-icon">
                                            <Plug size={22} />
                                        </div>

                                        <span className={`connected-app-status ${connectedMappings.length ? "connected" : "available"}`}>
                                            {connectedMappings.length ? "Connected" : "Available"}
                                        </span>
                                    </div>

                                    <h3>{appName}</h3>
                                    <p>{app.description || "External integration"}</p>

                                    <div className="connected-app-meta">
                                        <span>{app.category || "Integration"}</span>
                                        {app.supports_property_mapping && (
                                            <span>Property mapping supported</span>
                                        )}
                                    </div>

                                    <div className="connected-app-card-footer">
                                        <span>
                                            {connectedMappings.length
                                                ? `${connectedMappings.length} mapped ${connectedMappings.length === 1 ? "property" : "properties"}`
                                                : "Not connected"}
                                        </span>

                                        {app.app_url && (
                                            <a
                                                href={app.app_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="connected-app-open"
                                            >
                                                Open app <ArrowUpRight size={14} />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="connected-apps-section">
                <h3>Property mappings</h3>
                <p className="connected-apps-section-description">
                    Link your WaterBNB properties with external platform properties.
                </p>

                {mappings.length === 0 ? (
                    <div className="connected-apps-empty">
                        <Plug size={24} />
                        <strong>No property mappings yet</strong>
                        <span>Connect an external app to begin synchronizing property information.</span>
                    </div>
                ) : (
                    <div className="connected-apps-mappings">
                        {mappings.map((mapping, index) => (
                            <div className="connected-app-mapping-row" key={mapping.name || index}>
                                <div>
                                    <strong>{mapping.property_name || mapping.property || "Property"}</strong>
                                    <span>
                                        {mapping.external_app_name || mapping.external_app || "External app"}
                                    </span>
                                </div>
                                <span className="connected-app-status connected">Mapped</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}


export default function App() {
    const [activePage, setActivePage] = useState("overview");

    const [data, setData] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [actionLoading, setActionLoading] = useState("");
    const [loadingMoreBookings, setLoadingMoreBookings] = useState(false);

    const [search, setSearch] = useState("");

    const [mobileMenu, setMobileMenu] = useState(false);

    const [notice, setNotice] = useState("");
    const [accountProfile, setAccountProfile] = useState(null);

    useEffect(() => {
        if (!window.frappe?.call) return;

        window.frappe.call({
            method: "waterbnb.api.customer.get_customer_profile",
            callback: response => {
                if (response?.message) {
                    setAccountProfile(response.message);
                }
            },
            error: error => {
                console.error("Account profile could not load:", error);
            }
        });
    }, []);
    const [reviewPeriod, setReviewPeriod] = useState("month");
    const [reviewData, setReviewData] = useState(null);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [reviewsError, setReviewsError] = useState("");

    async function loadHostReviews(period = reviewPeriod) {
        setReviewsLoading(true);
        setReviewsError("");

        try {
            const result = await new Promise((resolve, reject) => {
                window.frappe.call({
                    method: "waterbnb.api.reviews.get_host_reviews",
                    args: { period },
                    callback: response => resolve(response?.message),
                    error: reject,
                });
            });

            setReviewData(result || null);
        } catch (err) {
            console.error("Host reviews could not load:", err);
            setReviewsError(err?.message || "Unable to load guest reviews.");
        } finally {
            setReviewsLoading(false);
        }
    }

    useEffect(() => {
        if (activePage === "reviews") {
            loadHostReviews(reviewPeriod);
        }
    }, [activePage, reviewPeriod]);

    // ----------------------------------------------
    // LOAD DASHBOARD
    // ----------------------------------------------

    async function loadDashboard(silent = false) {
        if (!silent) {
            setLoading(true);
            setError("");
        }

        try {
            const result = await frappeCall(
                "get_host_dashboard"
            );

            setData((previous) => {
                if (!previous || !silent) return result;

                const previousBookings = previous.bookings || [];
                const refreshedBookings = result.bookings || [];
                const refreshedNames = new Set(
                    refreshedBookings.map((booking) => booking.name)
                );

                const olderLoadedBookings = previousBookings.filter(
                    (booking) => !refreshedNames.has(booking.name)
                );

                return {
                    ...result,
                    bookings: [
                        ...refreshedBookings,
                        ...olderLoadedBookings
                    ],
                    bookings_has_more:
                        refreshedBookings.length + olderLoadedBookings.length
                        < (result.bookings_total ?? previousBookings.length)
                };
            });

        } catch (err) {
            console.error("Host dashboard refresh failed:", err);

            setError(
                err?.message ||
                "Unable to load the host dashboard."
            );

        } finally {
            if (!silent) {
                setLoading(false);
            }
        }
    }

    useEffect(() => {
        loadDashboard();

        const refreshInterval = window.setInterval(() => {
            loadDashboard(true);
        }, 60000);

        return () => window.clearInterval(refreshInterval);
    }, []);

    async function loadMoreBookings() {
        if (loadingMoreBookings) return;

        const currentCount = data?.bookings?.length || 0;
        setLoadingMoreBookings(true);

        try {
            const result = await frappeCall("get_host_bookings_page", {
                start: currentCount,
                page_length: 50
            });

            setData((previous) => {
                if (!previous) return previous;

                const existing = previous.bookings || [];
                const existingNames = new Set(
                    existing.map((booking) => booking.name)
                );

                const additional = (result?.bookings || []).filter(
                    (booking) => !existingNames.has(booking.name)
                );

                const combined = [...existing, ...additional];

                return {
                    ...previous,
                    bookings: combined,
                    bookings_total: result?.total ?? previous.bookings_total,
                    bookings_has_more: Boolean(result?.has_more)
                };
            });
        } catch (err) {
            console.error("Could not load more bookings:", err);
            setNotice(err?.message || "Could not load more bookings.");
        } finally {
            setLoadingMoreBookings(false);
        }
    }

    // ----------------------------------------------
    // BOOKING ACTIONS
    // ----------------------------------------------

    async function handleBookingAction(
        bookingName,
        decision
    ) {
        const label = `${bookingName}-${decision}`;

        setActionLoading(label);
        setNotice("");

        try {
            await frappeCall("respond_to_booking", {
                booking_name: bookingName,
                decision
            });

            const messages = {
                Approved: "Booking approved successfully.",
                Rejected: "Booking rejected successfully.",
                Completed: "Booking marked as completed.",
                Cancelled: "Booking cancelled successfully."
            };

            setNotice(messages[decision]);

            await loadDashboard();

        } catch (err) {
            console.error(err);

            setNotice(
                err?.message ||
                "Could not update this booking."
            );

        } finally {
            setActionLoading("");
        }
    }

    // ----------------------------------------------
    // DATA
    // ----------------------------------------------

    const properties = data?.properties || [];

    const bookings = data?.bookings || [];

    const stats = data?.stats || {};

    const pendingBookings = bookings.filter(
        (booking) => booking.status === "Pending"
    );

    // ----------------------------------------------
    // PROPERTY SEARCH
    // ----------------------------------------------

    const filteredProperties = useMemo(() => {
        const query = search.toLowerCase().trim();

        if (!query) return properties;

        return properties.filter((property) =>
            [
                property.listing_title,
                property.city,
                property.property_type
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(query)
        );
    }, [properties, search]);

    // ----------------------------------------------
    // REVENUE CHART
    // ----------------------------------------------

    const chartData = useMemo(() => {
        const months = [];

        for (let offset = 5; offset >= 0; offset--) {
            const date = new Date();

            date.setDate(1);
            date.setMonth(date.getMonth() - offset);

            months.push({
                key: `${date.getFullYear()}-${date.getMonth()}`,
                month: date.toLocaleDateString("en-IN", {
                    month: "short"
                }),
                revenue: 0
            });
        }

        bookings.forEach((booking) => {
            if (
                !["Approved", "Completed"].includes(
                    booking.status
                )
            ) {
                return;
            }

            const date = new Date(booking.creation);

            if (Number.isNaN(date.getTime())) return;

            const key =
                `${date.getFullYear()}-${date.getMonth()}`;

            const month = months.find(
                (item) => item.key === key
            );

            if (month) {
                month.revenue += Number(
                    booking.total_amount || 0
                );
            }
        });

        return months;
    }, [bookings]);

    const pageTitle = {
        overview: "Overview",
        properties: "My properties",
        bookings: "Bookings",
        reports: "Reports",
    connected_apps: "Connected Apps",
        reviews: "Reviews"
    }[activePage];

    function navigate(page) {
        setActivePage(page);
        setMobileMenu(false);
        setSearch("");
    }

    // --------------------------------------------------
    // RENDER
    // --------------------------------------------------

    return (
        <div className="dashboard-shell">

            {mobileMenu && (
                <button
                    className="mobile-overlay"
                    onClick={() => setMobileMenu(false)}
                    aria-label="Close navigation"
                />
            )}

            {/* SIDEBAR */}

            <aside
                className={`sidebar ${
                    mobileMenu ? "sidebar-open" : ""
                }`}
            >
                <div className="brand">

                    <div className="brand-mark">
                        W
                    </div>

                    <div>
                        <strong>WaterBNB</strong>
                        <span>HOST PORTAL</span>
                    </div>

                    <button
                        className="mobile-close"
                        onClick={() => setMobileMenu(false)}
                    >
                        <X size={20} />
                    </button>

                </div>

                <div className="sidebar-section-label">
                    WORKSPACE
                </div>

                <nav className="navigation">

                    {navigation.map((item) => {
                        const Icon = item.icon;

                        return (
                            <button
                                key={item.id}
                                className={`nav-item ${
                                    activePage === item.id
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() => navigate(item.id)}
                            >
                                <Icon size={19} />

                                <span>{item.label}</span>

                                {item.id === "bookings" &&
                                    pendingBookings.length > 0 && (
                                        <span className="nav-count">
                                            {pendingBookings.length}
                                        </span>
                                    )}
                            </button>
                        );
                    })}

                </nav>

                <div className="sidebar-bottom">

                    <div className="host-profile">

                        <div className="avatar host-account-avatar">
                            {accountProfile?.user_image ? (
                                <img src={accountProfile.user_image} alt="" />
                            ) : (
                                (accountProfile?.full_name || data?.user || "H")
                                    .charAt(0)
                                    .toUpperCase()
                            )}
                        </div>

                        <div className="profile-details">
                            <strong>{accountProfile?.full_name || data?.user || "Host"}</strong>
                            <span>{accountProfile?.email || "Property host"}</span>
                        </div>

                    </div>

                    <a href="/app" className="desk-link">
                        <LayoutDashboard size={17} />
                        Open Frappe Desk
                        <ArrowUpRight size={15} />
                    </a>

                </div>
            </aside>

            {/* MAIN AREA */}

            <main className="main-area">

                {/* TOP BAR */}

                <header className="topbar">

                    <div className="topbar-left">

                        <button
                            className="menu-toggle"
                            onClick={() => setMobileMenu(true)}
                        >
                            <Menu size={21} />
                        </button>

                        <div>
                            <div className="breadcrumb">
                                HOST PORTAL
                                <ChevronRight size={13} />
                                {pageTitle.toUpperCase()}
                            </div>

                            <h1>{pageTitle}</h1>
                        </div>

                    </div>

                    <div className="topbar-actions">

                        <button
                            className="icon-button"
                            title="Refresh dashboard"
                            onClick={loadDashboard}
                        >
                            <RefreshCw size={18} />
                        </button>

                        <button
                            className="notification-button"
                            onClick={() => navigate("bookings")}
                            title="Pending booking requests"
                        >
                            <Bell size={19} />

                            {pendingBookings.length > 0 && (
                                <span className="notification-dot" />
                            )}
                        </button>

                        <button
                            type="button"
                            className="top-avatar host-account-button"
                            onClick={() => window.location.assign("/user")}
                            title="My account"
                            aria-label="Open my WaterBNB account"
                        >
                            {accountProfile?.user_image ? (
                                <img src={accountProfile.user_image} alt="" />
                            ) : (
                                (accountProfile?.full_name || data?.user || "H")
                                    .charAt(0)
                                    .toUpperCase()
                            )}
                        </button>

                    </div>

                </header>

                {/* PAGE CONTENT */}

                <div className="page-content">

                    {notice && (
                        <div className="notice">

                            <CheckCircle2 size={17} />

                            {notice}

                            <button
                                onClick={() => setNotice("")}
                            >
                                <X size={16} />
                            </button>

                        </div>
                    )}

                    {error && (
                        <div className="error-panel">

                            <AlertCircle size={20} />

                            <div>
                                <strong>
                                    Dashboard could not load
                                </strong>

                                <p>{error}</p>

                                <button onClick={loadDashboard}>
                                    Try again
                                </button>
                            </div>

                        </div>
                    )}

                    {loading && !data ? (

                        <div className="loading-state">
                            <div className="loader" />
                            Loading your WaterBNB workspace...
                        </div>

                    ) : (

                        <>
                            {activePage === "overview" && (
                                <Overview
                                    stats={stats}
                                    bookings={bookings}
                                    pendingBookings={pendingBookings}
                                    chartData={chartData}
                                    actionLoading={actionLoading}
                                    onAction={handleBookingAction}
                                    onNavigate={navigate}
                                />
                            )}

                            {activePage === "properties" && (
                                <PropertiesPage
                                    properties={filteredProperties}
                                    search={search}
                                    setSearch={setSearch}
                                    onRefresh={loadDashboard}
                                />
                            )}

                            {activePage === "bookings" && (
                                <BookingsPage
                                    bookings={bookings}
                                    totalBookings={data?.bookings_total ?? bookings.length}
                                    hasMoreBookings={Boolean(data?.bookings_has_more)}
                                    loadingMore={loadingMoreBookings}
                                    onLoadMore={loadMoreBookings}
                                    pendingCount={stats.pending_bookings || 0}
                                    actionLoading={actionLoading}
                                    onAction={handleBookingAction}
                                />
                            )}

                            {activePage === "reports" && (
    <ReportsPage
        stats={stats}
        bookings={bookings}
        chartData={chartData}
    />
)}

{activePage === "reviews" && (
    <HostReviewsPage
        data={reviewData}
        loading={reviewsLoading}
        error={reviewsError}
        period={reviewPeriod}
        onPeriodChange={setReviewPeriod}
        onRefresh={() => loadHostReviews(reviewPeriod)}
    />
)}

{activePage === "connected_apps" && <ConnectedAppsPage />}

</>

                    )}

                </div>

            </main>
        </div>
    );
}

// --------------------------------------------------
// OVERVIEW PAGE
// --------------------------------------------------

function Overview({
    stats,
    bookings,
    pendingBookings,
    chartData,
    actionLoading,
    onAction,
    onNavigate
}) {
    return (
        <>

            <div className="welcome-row">

                <div>
                    <h2>Welcome back!</h2>
                    <p>
                        Here's what's happening with your properties.
                    </p>
                </div>

                <button
                    className="secondary-button"
                    onClick={() => onNavigate("properties")}
                >
                    <House size={17} />
                    View properties
                </button>

            </div>

            {/* STATISTICS */}

            <section className="stats-grid">

                <StatCard
                    title="Total properties"
                    value={stats.total_properties ?? 0}
                    detail="Properties assigned to you"
                    icon={House}
                    accent="purple"
                />

                <StatCard
                    title="Total bookings"
                    value={stats.total_bookings ?? 0}
                    detail="All booking requests"
                    icon={CalendarDays}
                    accent="blue"
                />

                <StatCard
                    title="Pending requests"
                    value={stats.pending_bookings ?? 0}
                    detail="Awaiting your response"
                    icon={Clock3}
                    accent="orange"
                />

                <StatCard
                    title="Booking revenue"
                    value={currency(stats.revenue)}
                    detail="Approved and completed stays"
                    icon={IndianRupee}
                    accent="green"
                />

            </section>

            {/* CHART AND QUICK STATS */}

            <section className="dashboard-grid">

                <article className="panel revenue-panel">

                    <div className="panel-heading">

                        <div>
                            <h3>Revenue overview</h3>
                            <p>
                                Last six months · Approved and completed bookings
                            </p>
                        </div>

                        <span className="panel-icon">
                            <ChartNoAxesCombined size={19} />
                        </span>

                    </div>

                    <div className="chart-container">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >
                            <AreaChart data={chartData}>

                                <defs>
                                    <linearGradient
                                        id="revenueFill"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#7457e8"
                                            stopOpacity={0.22}
                                        />

                                        <stop
                                            offset="100%"
                                            stopColor="#7457e8"
                                            stopOpacity={0}
                                        />
                                    </linearGradient>
                                </defs>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#ececf2"
                                />

                                <XAxis
                                    dataKey="month"
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(value) =>
                                        value >= 1000
                                            ? `₹${Math.round(value / 1000)}k`
                                            : `₹${value}`
                                    }
                                />

                                <Tooltip
                                    formatter={(value) =>
                                        currency(value)
                                    }
                                />

                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#7457e8"
                                    strokeWidth={2.5}
                                    fill="url(#revenueFill)"
                                />

                            </AreaChart>
                        </ResponsiveContainer>

                    </div>

                </article>

                <article className="panel quick-panel">

                    <div className="panel-heading">
                        <div>
                            <h3>At a glance</h3>
                            <p>Your booking activity</p>
                        </div>
                    </div>

                    <div className="quick-stat">

                        <div className="quick-stat-icon orange-bg">
                            <Clock3 size={19} />
                        </div>

                        <div>
                            <strong>
                                {stats.pending_bookings ?? 0}
                            </strong>
                            <span>Awaiting response</span>
                        </div>

                    </div>

                    <div className="quick-stat">

                        <div className="quick-stat-icon green-bg">
                            <CheckCircle2 size={19} />
                        </div>

                        <div>
                            <strong>
                                {stats.approved_bookings ?? 0}
                            </strong>
                            <span>Approved bookings</span>
                        </div>

                    </div>

                    <div className="quick-stat">

                        <div className="quick-stat-icon blue-bg">
                            <House size={19} />
                        </div>

                        <div>
                            <strong>
                                {stats.total_properties ?? 0}
                            </strong>
                            <span>Managed properties</span>
                        </div>

                    </div>

                    <button
                        className="text-button"
                        onClick={() => onNavigate("bookings")}
                    >
                        Manage bookings
                        <ArrowUpRight size={16} />
                    </button>

                </article>

            </section>

            {/* RECENT BOOKINGS */}

            <section className="panel bookings-panel">

                <div className="panel-heading">

                    <div>
                        <h3>Recent booking requests</h3>
                        <p>
                            Review and respond to your latest requests.
                        </p>
                    </div>

                    <button
                        className="text-button"
                        onClick={() => onNavigate("bookings")}
                    >
                        View all
                        <ChevronRight size={16} />
                    </button>

                </div>

                {pendingBookings.length === 0 ? (

                    <EmptyState
                        icon={CalendarDays}
                        title="You're all caught up"
                        description="There are no pending booking requests at the moment."
                    />

                ) : (

                    <BookingTable
                        bookings={pendingBookings.slice(0, 5)}
                        actionLoading={actionLoading}
                        onAction={onAction}
                    />

                )}

            </section>

        </>
    );
}

// --------------------------------------------------
// BOOKING TABLE WITH TICK AND CROSS ACTIONS
// --------------------------------------------------

function BookingTable({
    bookings,
    actionLoading,
    onAction
}) {
    return (
        <div className="table-wrap">

            <table>

                <thead>
                    <tr>
                        <th className="quick-action-heading">
                            ACTIONS
                        </th>
                        <th>PROPERTY</th>
                        <th>CUSTOMER</th>
                        <th>STAY</th>
                        <th>AMOUNT</th>
                        <th>STATUS</th>
                        <th>MANAGE</th>
                    </tr>
                </thead>

                <tbody>

                    {bookings.map((booking) => {

                        const canComplete =
                            booking.status === "Approved";

                        const canCancel =
                            ["Pending", "Approved"].includes(
                                booking.status
                            );

                        const busy = Boolean(actionLoading);

                        return (
                            <tr key={booking.name}>

                                {/* LEFT SIDE QUICK ACTIONS */}

                                <td>
                                    <div className="quick-actions">

                                        {canComplete && (
                                            <button
                                                className="quick-action complete-action"
                                                disabled={busy}
                                                title="Mark booking as completed"
                                                aria-label="Mark as completed"
                                                onClick={() =>
                                                    onAction(
                                                        booking.name,
                                                        "Completed"
                                                    )
                                                }
                                            >
                                                <Check size={16} />
                                            </button>
                                        )}

                                        {canCancel && (
                                            <button
                                                className="quick-action cancel-action"
                                                disabled={busy}
                                                title="Cancel booking"
                                                aria-label="Cancel booking"
                                                onClick={() => {
                                                    if (
                                                        window.confirm(
                                                            "Are you sure you want to cancel this booking?"
                                                        )
                                                    ) {
                                                        onAction(
                                                            booking.name,
                                                            "Cancelled"
                                                        );
                                                    }
                                                }}
                                            >
                                                <X size={16} />
                                            </button>
                                        )}

                                        {!canComplete && !canCancel && (
                                            <span className="no-action">
                                                —
                                            </span>
                                        )}

                                    </div>
                                </td>

                                {/* PROPERTY */}

                                <td>
                                    <strong>
                                        {booking.property_title || booking.property}
                                    </strong>

                                    <span className="sub-cell">
                                        {booking.property}
                                    </span>
                                </td>

                                {/* CUSTOMER */}

                                <td>
                                    {booking.customer || "Guest"}
                                </td>

                                {/* STAY */}

                                <td>
                                    <div>
                                        <strong>{dateLabel(booking.check_in)}</strong>
                                        <span className="sub-cell">
                                            Check-in: {formatBookingTime(booking.check_in_time, "15:00")}
                                        </span>
                                    </div>

                                    <div style={{ marginTop: "8px" }}>
                                        <strong>{dateLabel(booking.check_out)}</strong>
                                        <span className="sub-cell">
                                            Check-out: {formatBookingTime(booking.check_out_time, "11:00")}
                                        </span>
                                    </div>
                                </td>

                                {/* AMOUNT */}

                                <td className="amount-cell">
                                    {currency(booking.total_amount)}
                                </td>

                                {/* STATUS */}

                                <td>
                                    <Status value={booking.status} />
                                </td>

                                {/* RIGHT SIDE ACCEPT / REJECT */}

                                <td>

                                    {booking.status === "Pending" ? (

                                        <div className="action-group">

                                            <button
                                                className="approve-button"
                                                disabled={busy}
                                                onClick={() =>
                                                    onAction(
                                                        booking.name,
                                                        "Approved"
                                                    )
                                                }
                                            >
                                                {actionLoading ===
                                                `${booking.name}-Approved`
                                                    ? "..."
                                                    : "Accept"}
                                            </button>

                                            <button
                                                className="reject-button"
                                                disabled={busy}
                                                onClick={() =>
                                                    onAction(
                                                        booking.name,
                                                        "Rejected"
                                                    )
                                                }
                                            >
                                                {actionLoading ===
                                                `${booking.name}-Rejected`
                                                    ? "..."
                                                    : "Reject"}
                                            </button>

                                        </div>

                                    ) : (

                                        <span className="no-action">
                                            —
                                        </span>

                                    )}

                                </td>

                            </tr>
                        );

                    })}

                </tbody>

            </table>

        </div>
    );
}

// --------------------------------------------------
// PROPERTIES PAGE
// --------------------------------------------------

function PropertiesPage({
    properties,
    search,
    setSearch,
    onRefresh
}) {
    const [editing, setEditing] = useState("");
    const [form, setForm] = useState(null);
    const [options, setOptions] = useState({});
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploadingPhotos, setUploadingPhotos] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    function updateField(field, value) {
        setForm((current) => ({ ...current, [field]: value }));
    }

    function descriptionToText(value) {
        const doc = new DOMParser().parseFromString(
            String(value || ""),
            "text/html"
        );

        doc.querySelectorAll("br").forEach((element) => {
            element.replaceWith("\\n");
        });

        doc.querySelectorAll("p, div, li").forEach((element) => {
            element.append("\\n");
        });

        return (doc.body.textContent || "")
            .replace(/\\n{3,}/g, "\\n\\n")
            .trim();
    }

    function descriptionToHtml(value) {
        const escapeHtml = (text) =>
            String(text)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");

        return String(value || "")
            .split(/\\n\\s*\\n/)
            .map((paragraph) => {
                const lines = paragraph
                    .split("\\n")
                    .map(escapeHtml)
                    .join("<br>");
                return lines ? `<p>${lines}</p>` : "";
            })
            .join("");
    }

    async function openEditor(propertyName) {
        if (editing === propertyName) {
            setEditing("");
            setForm(null);
            setError("");
            return;
        }

        setEditing(propertyName);
        setForm(null);
        setError("");
        setNotice("");
        setLoading(true);

        try {
            const result = await frappeCall("get_my_property_details", {
                property_name: propertyName
            });

            setForm({
                ...result.property,
                photos: Array.isArray(result.property.photos)
                    ? result.property.photos
                    : [],
                description: descriptionToText(result.property.description)
            });
            setOptions(result.options || {});
        } catch (err) {
            console.error("Property editor loading failed:", err);
            setError(err?.message || "Could not load property details.");
        } finally {
            setLoading(false);
        }
    }

    async function uploadPropertyImage(file, fieldname = "") {
        const body = new FormData();
        body.append("file", file);
        body.append("doctype", "Property Listing");
        body.append("docname", editing);
        body.append("is_private", "0");

        if (fieldname) {
            body.append("fieldname", fieldname);
        }

        const response = await fetch("/api/method/upload_file", {
            method: "POST",
            body,
            credentials: "same-origin",
            headers: {
                "X-Frappe-CSRF-Token": window.frappe?.csrf_token || ""
            }
        });

        const result = await response.json();

        if (!response.ok || result.exc || !result.message?.file_url) {
            throw new Error(
                result._server_messages
                    ? JSON.parse(result._server_messages).join(", ")
                    : "Image upload failed."
            );
        }

        return result.message.file_url;
    }

    async function handleCoverUpload(event) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file || !editing) return;

        if (!file.type.startsWith("image/")) {
            setError("Please select an image file.");
            return;
        }

        setUploadingPhotos(true);
        setError("");

        try {
            const url = await uploadPropertyImage(file, "cover_image");
            updateField("cover_image", url);
        } catch (err) {
            console.error(err);
            setError(err.message || "Could not upload cover image.");
        } finally {
            setUploadingPhotos(false);
        }
    }

    async function handleAdditionalPhotos(event) {
        const files = Array.from(event.target.files || []);
        event.target.value = "";
        if (!files.length || !editing) return;

        const existing = form.photos || [];
        const remaining = 5 - existing.length;

        if (remaining <= 0) {
            setError("You can add a maximum of 5 additional photos.");
            return;
        }

        if (files.length > remaining) {
            setError(`You can add only ${remaining} more photo(s).`);
            return;
        }

        if (files.some((file) => !file.type.startsWith("image/"))) {
            setError("Please select image files only.");
            return;
        }

        setUploadingPhotos(true);
        setError("");

        try {
            const uploaded = [];

            for (const file of files) {
                const url = await uploadPropertyImage(file);
                uploaded.push(url);
            }

            updateField("photos", [...existing, ...uploaded]);
        } catch (err) {
            console.error(err);
            setError(err.message || "Could not upload additional photos.");
        } finally {
            setUploadingPhotos(false);
        }
    }

    async function saveProperty() {
        if (!form || !editing) return;

        setSaving(true);
        setError("");
        setNotice("");

        try {
            const payload = {
                ...form,
                description: descriptionToHtml(form.description),
                price_per_night: Number(form.price_per_night),
                maximum_capacity: Number(form.maximum_capacity),
                latitude: form.latitude === "" ? null : form.latitude,
                longitude: form.longitude === "" ? null : form.longitude,
            };

            await frappeCall("update_my_property", {
                property_name: editing,
                values: JSON.stringify(payload)
            });

            setNotice("Property updated successfully.");
            setEditing("");
            setForm(null);
            await onRefresh?.(true);
        } catch (err) {
            console.error("Property update failed:", err);
            setError(err?.message || "Could not save property changes.");
        } finally {
            setSaving(false);
        }
    }

    const input = (label, field, type = "text") => (
        <label className="property-edit-field" key={field}>
            <span>{label}</span>
            <input
                type={type}
                value={form?.[field] ?? ""}
                onChange={(event) => updateField(field, event.target.value)}
            />
        </label>
    );

    const select = (label, field, values) => {
        const isPropertyType = field === "property_type";
        const isCity = field === "city";
        const isBookingArrangement = field === "booking_arrangement";

        const customFlag = isPropertyType
            ? "use_custom_property_type"
            : isCity
                ? "use_custom_city"
                : "use_custom_booking_arrangement";

        const isCustom = isPropertyType || isCity || isBookingArrangement;

        return (
            <label className="property-edit-field" key={field}>
                <span>{label}</span>
                <select
                    value={
                        isCustom && form?.[customFlag]
                            ? "Other"
                            : form?.[field] || ""
                    }
                    onChange={(event) => {
                        const value = event.target.value;

                        if (isPropertyType || isCity || isBookingArrangement) {
                            const customField = isPropertyType
                                ? "custom_property_type"
                                : isCity
                                    ? "custom_city"
                                    : "custom_booking_arrangement";

                            setForm((current) => ({
                                ...current,
                                [field]: value === "Other"
                                    ? (isBookingArrangement ? "Other" : "")
                                    : value,
                                [customFlag]: value === "Other" ? 1 : 0,
                                [customField]: value === "Other"
                                    ? current[customField]
                                    : ""
                            }));
                        } else {
                            updateField(field, value);
                        }
                    }}
                >
                    <option value="">Select {label.toLowerCase()}</option>
                    {(values || []).map((item) => {
                        const value = typeof item === "string" ? item : item.name;
                        const display = typeof item === "string"
                            ? item
                            : item.city_name || item.locality_name || item.name;

                        return (
                            <option key={value} value={value}>{display}</option>
                        );
                    })}
                    {isCustom && <option value="Other">Other</option>}
                </select>
            </label>
        );
    };

    return (
        <>
            <div className="welcome-row">
                <div>
                    <h2>Your properties</h2>
                    <p>Manage the stays associated with your account.</p>
                </div>
            </div>

            <div className="toolbar">
                <div className="search-box">
                    <Search size={18} />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search properties or cities..."
                    />
                </div>

                <button
                    className="add-property-btn"
                    onClick={() => window.location.assign("/becomehost")}
                >
                    Add Property
                </button>
            </div>

            {notice && <div className="property-edit-notice">{notice}</div>}

            {properties.length === 0 ? (
                <EmptyState
                    icon={House}
                    title="No properties found"
                    description="Properties assigned to your account will appear here."
                />
            ) : (
                <div className="property-grid">
                    {properties.map((property) => {
                        const isEditing = editing === property.name;

                        return (
                            <article className={`property-card ${isEditing ? "property-card-editing" : ""}`} key={property.name}>
                                <div className="property-image">
                                    {property.cover_image ? (
                                        <img src={property.cover_image} alt={property.listing_title} />
                                    ) : (
                                        <div className="image-placeholder">
                                            <House size={30} />
                                        </div>
                                    )}

                                    <div className="image-status">
                                        <Status
                                            value={
                                                property.approve === "Approved"
                                                    ? property.status
                                                    : property.approve
                                            }
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        className="property-edit-icon"
                                        onClick={() => openEditor(property.name)}
                                        title={isEditing ? "Close editor" : "Edit property"}
                                        aria-label={isEditing ? "Close editor" : "Edit property"}
                                    >
                                        {isEditing ? <X size={17} /> : <Pencil size={17} />}
                                    </button>
                                </div>

                                <div className="property-card-content">
                                    <div className="property-type">{property.property_type}</div>
                                    <h3>{property.listing_title}</h3>

                                    <div className="property-location">
                                        <MapPin size={15} />
                                        {property.city || "Location not specified"}
                                    </div>

                                    <div className="property-meta">
                                        <span>
                                            <Users size={15} />
                                            {property.maximum_capacity || 0} guests
                                        </span>
                                        <span>
                                            <BedDouble size={15} />
                                            {property.booking_arrangement || "Stay"}
                                        </span>
                                    </div>

                                    <div className="property-price">
                                        {currency(property.price_per_night)}
                                        <span>/ night</span>
                                    </div>
                                </div>

                                {isEditing && (
                                    <div className="property-editor">
                                        {loading ? (
                                            <div className="property-editor-loading">
                                                <RefreshCw className="spin" size={20} />
                                                Loading property details...
                                            </div>
                                        ) : form ? (
                                            <>
                                                <div className="property-editor-heading">
                                                    <div>
                                                        <h3>Edit property</h3>
                                                        <p>Changes are saved to your listing.</p>
                                                    </div>
                                                </div>

                                                <div className="property-edit-grid">
                                                    {input("Listing title", "listing_title")}
                                                    {select("Property type", "property_type", options.property_types)}
                                                    {form.use_custom_property_type
                                                        ? input("Specify property type", "custom_property_type")
                                                        : null}
                                                    {select("Booking arrangement", "booking_arrangement", [
                                                        "Entire Place", "Private Room", "Shared Room", "Other"
                                                    ])}
                                                    {form.use_custom_booking_arrangement
                                                        ? input("Specify booking arrangement", "custom_booking_arrangement")
                                                        : null}
                                                    {input("Price per night (₹)", "price_per_night", "number")}
                                                    {input("Maximum guests", "maximum_capacity", "number")}
                                                    {select("State", "state", options.states)}
                                                    {select("City", "city", options.cities)}
                                                    {form.use_custom_city
                                                        ? input("Specify city", "custom_city")
                                                        : null}
                                                    {select("Locality", "locality", options.localities)}
                                                    {input("Latitude", "latitude", "number")}
                                                    {input("Longitude", "longitude", "number")}

                                                </div>

                                                <section className="property-photo-editor">
                                                    <div className="property-photo-section-heading">
                                                        <div>
                                                            <h4>Property photos</h4>
                                                            <p>Choose a cover image and up to 5 additional photos.</p>
                                                        </div>
                                                    </div>

                                                    <div className="property-cover-upload">
                                                        <strong>Cover image</strong>
                                                        {form.cover_image ? (
                                                            <div className="property-cover-preview">
                                                                <img src={form.cover_image} alt="Property cover" />
                                                                <button
                                                                    type="button"
                                                                    onClick={() => updateField("cover_image", "")}
                                                                    disabled={uploadingPhotos}
                                                                >
                                                                    Remove cover
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="property-photo-empty">No cover image selected</div>
                                                        )}
                                                        <label className="property-upload-button">
                                                            {uploadingPhotos ? "Uploading..." : "Upload cover image"}
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                onChange={handleCoverUpload}
                                                                disabled={uploadingPhotos}
                                                            />
                                                        </label>
                                                    </div>

                                                    <div className="property-additional-upload">
                                                        <div className="property-photo-section-heading">
                                                            <strong>Additional photos</strong>
                                                            <span>{(form.photos || []).length} / 5</span>
                                                        </div>

                                                        <div className="property-photo-grid">
                                                            {(form.photos || []).map((url, index) => (
                                                                <div className="property-photo-item" key={`${url}-${index}`}>
                                                                    <img src={url} alt={`Property photo ${index + 1}`} />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateField(
                                                                            "photos",
                                                                            (form.photos || []).filter((_, i) => i !== index)
                                                                        )}
                                                                        disabled={uploadingPhotos}
                                                                        aria-label={`Remove photo ${index + 1}`}
                                                                    >
                                                                        <X size={15} />
                                                                    </button>
                                                                </div>
                                                            ))}

                                                            {(form.photos || []).length < 5 && (
                                                                <label className="property-photo-add">
                                                                    <Plus size={22} />
                                                                    <span>Add photo</span>
                                                                    <input
                                                                        type="file"
                                                                        accept="image/*"
                                                                        multiple
                                                                        onChange={handleAdditionalPhotos}
                                                                        disabled={uploadingPhotos}
                                                                    />
                                                                </label>
                                                            )}
                                                        </div>
                                                        {uploadingPhotos && (
                                                            <p className="property-photo-uploading">
                                                                <RefreshCw className="spin" size={14} />
                                                                Uploading image...
                                                            </p>
                                                        )}
                                                    </div>
                                                </section>

                                                <label className="property-edit-field property-edit-full">
                                                    <span>Address</span>
                                                    <textarea
                                                        rows={2}
                                                        value={form.address || ""}
                                                        onChange={(event) => updateField("address", event.target.value)}
                                                    />
                                                </label>

                                                <label className="property-edit-field property-edit-full">
                                                    <span>Description</span>
                                                    <textarea
                                                        rows={4}
                                                        value={form.description || ""}
                                                        onChange={(event) => updateField("description", event.target.value)}
                                                    />
                                                </label>

                                                <div className="property-amenities-editor">
                                                    <strong>Amenities</strong>
                                                    <div className="property-amenities-grid">
                                                        {(options.amenities || []).map((amenity) => (
                                                            <label key={amenity}>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={(form.amenities || []).includes(amenity)}
                                                                    onChange={(event) => {
                                                                        const current = form.amenities || [];
                                                                        updateField(
                                                                            "amenities",
                                                                            event.target.checked
                                                                                ? [...current, amenity]
                                                                                : current.filter((item) => item !== amenity)
                                                                        );
                                                                    }}
                                                                />
                                                                {amenity}
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>

                                                <label className="property-edit-field property-edit-full">
                                                    <span>Other amenities</span>
                                                    <textarea
                                                        rows={2}
                                                        value={form.custom_amenities || ""}
                                                        onChange={(event) => updateField("custom_amenities", event.target.value)}
                                                    />
                                                </label>

                                                {error && <div className="property-edit-error">{error}</div>}

                                                <div className="property-editor-actions">
                                                    <button
                                                        type="button"
                                                        className="property-cancel-btn"
                                                        onClick={() => {
                                                            setEditing("");
                                                            setForm(null);
                                                            setError("");
                                                        }}
                                                        disabled={saving}
                                                    >
                                                        Cancel
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="property-save-btn"
                                                        onClick={saveProperty}
                                                        disabled={saving}
                                                    >
                                                        <Save size={16} />
                                                        {saving ? "Saving..." : "Save changes"}
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                {error && <div className="property-edit-error">{error}</div>}
                                                <button
                                                    type="button"
                                                    className="property-cancel-btn"
                                                    onClick={() => setEditing("")}
                                                >
                                                    Close
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </>
    );
}

// --------------------------------------------------
// BOOKINGS PAGE
// --------------------------------------------------

function BookingsPage({
    bookings,
    totalBookings,
    hasMoreBookings,
    loadingMore,
    onLoadMore,
    pendingCount,
    actionLoading,
    onAction
}) {
    const [filter, setFilter] = useState("All");

    const filtered = bookings.filter(
        (booking) =>
            filter === "All" ||
            booking.status === filter
    );

    const filters = [
        "All",
        "Pending",
        "Approved",
        "Rejected",
        "Cancelled",
        "Completed"
    ];

    return (
        <>
            <div className="welcome-row">
                <div>
                    <h2>Booking management</h2>
                    <p>Review guest reservations and manage their status.</p>
                </div>
            </div>

            <div className="filter-tabs">
                {filters.map((status) => (
                    <button
                        key={status}
                        className={filter === status ? "selected" : ""}
                        onClick={() => setFilter(status)}
                    >
                        {status}
                        {status === "Pending" && (
                            <span>{pendingCount}</span>
                        )}
                    </button>
                ))}
            </div>

            <section className="panel bookings-panel">
                {filtered.length === 0 ? (
                    <EmptyState
                        icon={CalendarDays}
                        title="No bookings here"
                        description="There are no bookings matching this filter."
                    />
                ) : (
                    <BookingTable
                        bookings={filtered}
                        actionLoading={actionLoading}
                        onAction={onAction}
                    />
                )}

                <div className="bookings-pagination">
                    <span>
                        Showing {bookings.length} of {totalBookings} bookings
                    </span>

                    {hasMoreBookings && (
                        <button
                            type="button"
                            className="load-more-bookings"
                            onClick={onLoadMore}
                            disabled={loadingMore}
                        >
                            {loadingMore ? "Loading..." : "Load 50 more"}
                        </button>
                    )}
                </div>
            </section>
        </>
    );
}

// --------------------------------------------------

// REPORTS PAGE
// --------------------------------------------------

function ReportsPage({
    stats,
    bookings,
    chartData
}) {
    const approved = bookings.filter(
        (booking) => booking.status === "Approved"
    ).length;

    const completed = bookings.filter(
        (booking) => booking.status === "Completed"
    ).length;

    const rejected = bookings.filter(
        (booking) => booking.status === "Rejected"
    ).length;

    return (
        <>

            <div className="welcome-row">

                <div>
                    <h2>Reports & insights</h2>
                    <p>
                        A snapshot of your hosting performance.
                    </p>
                </div>

            </div>

            <section className="stats-grid">

                <StatCard
                    title="Revenue"
                    value={currency(stats.revenue)}
                    detail="Approved and completed bookings"
                    icon={IndianRupee}
                    accent="green"
                />

                <StatCard
                    title="Approved"
                    value={approved}
                    detail="Current confirmed bookings"
                    icon={CheckCircle2}
                    accent="blue"
                />

                <StatCard
                    title="Completed"
                    value={completed}
                    detail="Completed stays"
                    icon={CalendarDays}
                    accent="purple"
                />

                <StatCard
                    title="Rejected"
                    value={rejected}
                    detail="Rejected booking requests"
                    icon={XCircle}
                    accent="orange"
                />

            </section>

            <section className="panel revenue-panel">

                <div className="panel-heading">

                    <div>
                        <h3>Monthly revenue</h3>
                        <p>
                            Based on booking creation month.
                        </p>
                    </div>

                </div>

                <div className="chart-container large-chart">

                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >
                        <AreaChart data={chartData}>

                            <defs>
                                <linearGradient
                                    id="reportFill"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#7457e8"
                                        stopOpacity={0.2}
                                    />

                                    <stop
                                        offset="100%"
                                        stopColor="#7457e8"
                                        stopOpacity={0}
                                    />
                                </linearGradient>
                            </defs>

                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#ececf2"
                            />

                            <XAxis
                                dataKey="month"
                                axisLine={false}
                                tickLine={false}
                            />

                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={(value) =>
                                    `₹${value}`
                                }
                            />

                            <Tooltip
                                formatter={(value) =>
                                    currency(value)
                                }
                            />

                            <Area
                                type="monotone"
                                dataKey="revenue"
                                stroke="#7457e8"
                                strokeWidth={2.5}
                                fill="url(#reportFill)"
                            />

                        </AreaChart>
                    </ResponsiveContainer>

                </div>

            </section>

        </>
    );
}
