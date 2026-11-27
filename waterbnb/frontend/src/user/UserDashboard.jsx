import React, { useEffect, useState } from "react";
import {
    LayoutDashboard,
    UserRound,
    ShieldCheck,
    CalendarDays,
    LogOut,
    ArrowUpRight,
    ChevronRight,
    Clock3,
    CheckCircle2,
    XCircle,
    Settings,
    Menu,
    X,
    Star,
} from "lucide-react";
import "./UserDashboard.css";

const NAV_ITEMS = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "personal", label: "Personal Information", icon: UserRound },
    { id: "privacy", label: "Privacy & Security", icon: ShieldCheck },
    { id: "bookings", label: "My Bookings", icon: CalendarDays },
    { id: "reviews", label: "My Reviews", icon: Star },
];

function Overview({ user, onNavigate, stats, bookings, bookingsLoading }) {
    function formatDate(value) {
        if (!value) return "—";
        return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
            day: "numeric", month: "short", year: "numeric"
        });
    }

    function formatAmount(value) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency", currency: "INR", maximumFractionDigits: 0
        }).format(value || 0);
    }

    return (
        <>
            <div className="wb-user-welcome">
                <div>
                    <span className="wb-user-eyebrow">YOUR WATERBNB ACCOUNT</span>
                    <h1>Welcome back, {user.name}.</h1>
                    <p>Your personal space to manage your stays and account.</p>
                </div>
            </div>

            <div className="wb-user-stats">
                {[
                    { label: "Total bookings", value: stats.total_bookings, icon: CalendarDays, note: "All your reservations" },
                    { label: "Upcoming stays", value: stats.upcoming_stays, icon: Clock3, note: "Pending and approved stays" },
                    { label: "Completed stays", value: stats.completed_stays, icon: CheckCircle2, note: "Your travel history" },
                ].map(item => {
                    const Icon = item.icon;
                    return (
                        <div className="wb-user-stat-card" key={item.label}>
                            <span className="wb-user-stat-icon"><Icon /></span>
                            <span className="wb-user-stat-label">{item.label}</span>
                            <strong>{item.value ?? 0}</strong>
                            <small>{item.note}</small>
                        </div>
                    );
                })}
            </div>

            <section className="wb-user-panel">
                <div className="wb-user-panel-heading">
                    <div>
                        <h2>Recent bookings</h2>
                        <p>Your latest reservations at a glance.</p>
                    </div>
                    <button className="wb-user-text-link" onClick={() => onNavigate("bookings")}>
                        View all <ArrowUpRight size={16} />
                    </button>
                </div>

                {bookingsLoading ? (
                    <div className="wb-user-recent-loading">Loading your reservations...</div>
                ) : bookings.length ? (
                    <div className="wb-user-recent-list">
                        {bookings.slice(0, 3).map(booking => (
                            <button
                                className="wb-user-recent-booking"
                                key={booking.name}
                                onClick={() => onNavigate("bookings")}
                            >
                                {booking.cover_image ? (
                                    <img src={booking.cover_image} alt="" />
                                ) : (
                                    <span className="wb-user-recent-placeholder" aria-hidden="true" />
                                )}
                                <span className="wb-user-recent-info">
                                    <strong>{booking.property_title || booking.property}</strong>
                                    <small>{formatDate(booking.check_in)} – {formatDate(booking.check_out)}</small>
                                    <small>{booking.number_of_guests || 1} guests · {booking.name}</small>
                                </span>
                                <span className="wb-user-recent-end">
                                    <strong>{formatAmount(booking.total_amount)}</strong>
                                    <span className={`wb-user-booking-status status-${(booking.status || "").toLowerCase()}`}>
                                        {booking.status}
                                    </span>
                                </span>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="wb-user-empty">
                        <h3>Your stays will show up here</h3>
                        <p>Once you make a booking, you can track its status and manage it from this dashboard.</p>
                        <a href="/properties" className="wb-user-primary-button">
                            Explore stays <ArrowUpRight size={16} />
                        </a>
                    </div>
                )}
            </section>

            <section className="wb-user-panel wb-user-account-panel">
                <div className="wb-user-panel-heading">
                    <div>
                        <h2>Account details</h2>
                        <p>Your WaterBNB profile information.</p>
                    </div>
                </div>
                <div className="wb-user-account-row">
                    <div className="wb-user-account-avatar">
                        {user.imagee
                            ? <img src={user.imagee} alt="" />
                            : user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="wb-user-account-copy">
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                    </div>
                    <button className="wb-user-icon-button" onClick={() => onNavigate("personal")} aria-label="Edit profile">
                        <ChevronRight />
                    </button>
                </div>
            </section>
        </>
    );
}

function PersonalInformation({ user, onProfileSaved, onImageUploaded, onImageRemoved }) {
    const [firstName, setFirstName] = useState(user.first_name || "");
    const [lastName, setLastName] = useState(user.last_name || "");
    const [mobile, setMobile] = useState(user.mobile_no || "");
    const [email, setEmail] = useState(user.email || "");
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [removing, setRemoving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    function saveProfile(event) {
        event.preventDefault();
        setSaving(true);
        setMessage("");
        setError("");

        window.frappe.call({
            method: "waterbnb.api.customer.update_customer_profile",
            args: {
                first_name: firstName,
                last_name: lastName,
                mobile_no: mobile,
                email: email.trim(),
            },
            callback: response => {
                if (response?.message) {
                    onProfileSaved(response.message);
                    setMessage("Your profile has been saved to WaterBNB.");
                } else {
                    setError("We couldn't save your changes.");
                }
                setSaving(false);
            },
            error: () => {
                setError("Profile update failed. Please try again.");
                setSaving(false);
            },
        });
    }

    function uploadImage(event) {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
            setError("Choose a PNG, JPG or WEBP image.");
            event.target.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setError("Your profile image must be smaller than 2 MB.");
            event.target.value = "";
            return;
        }

        setUploading(true);
        setError("");
        setMessage("");

        const reader = new FileReader();

        reader.onload = () => {
            window.frappe.call({
                method: "waterbnb.api.customer.upload_customer_profile_image",
                args: {
                    image_data: reader.result,
                    file_name: file.name,
                },
                callback: response => {
                    if (response?.message?.user_image) {
                        onImageUploaded(response.message.user_image);
                        setMessage("Your profile picture has been updated.");
                    } else {
                        setError("The profile picture could not be saved.");
                    }
                    setUploading(false);
                },
                error: () => {
                    setError("Image upload failed. Please try again.");
                    setUploading(false);
                },
            });
        };

        reader.onerror = () => {
            setError("Unable to read the selected image.");
            setUploading(false);
        };

        reader.readAsDataURL(file);
    }


    function removeImage() {
        if (!user.image || removing || uploading) return;

        if (!window.confirm("Remove your profile photo?")) return;

        setRemoving(true);
        setError("");
        setMessage("");

        window.frappe.call({
            method: "waterbnb.api.customer.remove_customer_profile_image",
            callback: response => {
                try {
                    if (response?.message?.success) {
                        onImageRemoved?.();
                        setMessage("Your profile photo has been removed.");
                    } else {
                        setError("The profile photo could not be removed.");
                    }
                } catch (err) {
                    console.error("Profile photo UI update failed:", err);
                    setError("Photo removal completed, but the page could not update.");
                } finally {
                    setRemoving(false);
                }
            },
            error: () => {
                setError("Failed to remove your profile photo. Please try again.");
                setRemoving(false);
            }
        });
    }

    return (
        <>
            <div className="wb-user-page-heading">
                <span className="wb-user-eyebrow">YOUR ACCOUNT</span>
                <h1>Personal Information</h1>
                <p>Keep your WaterBNB profile up to date.</p>
            </div>

            <section className="wb-user-panel">
                <div className="wb-user-profile-heading">
                    <div className="wb-user-large-avatar">
                        {user.image
                            ? <img src={user.image} alt="Profile" />
                            : user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="wb-user-photo-copy">
                        <h2>{user.name}</h2>
                        <p>Your WaterBNB profile photo</p>
                        <div className="wb-user-photo-actions">
                            <label className="wb-user-upload-button">
                                {uploading ? "Uploading..." : "Change photo"}
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={uploadImage}
                                    disabled={uploading || removing}
                                />
                            </label>
                            {user.image && (
                                <button
                                    type="button"
                                    className="wb-user-remove-photo-button"
                                    onClick={removeImage}
                                    disabled={uploading || removing}
                                >
                                    {removing ? "Removing..." : "Remove photo"}
                                </button>
                            )}
                        </div>
                        <small>PNG, JPG or WEBP · Maximum 2 MB</small>
                    </div>
                </div>

                <form className="wb-user-profile-form" onSubmit={saveProfile}>
                    <div className="wb-user-form-grid">
                        <label>
                            First name
                            <input
                                value={firstName}
                                onChange={event => setFirstName(event.target.value)}
                                maxLength={50}
                                required
                            />
                        </label>
                        <label>
                            Last name
                            <input
                                value={lastName}
                                onChange={event => setLastName(event.target.value)}
                                maxLength={50}
                            />
                        </label>
                        <label>
                            Email address
                            <input
                                type="email"
                                value={email}
                                onChange={event => setEmail(event.target.value)}
                                maxLength={140}
                                autoComplete="email"
                                required
                            />
                            <small>Email changes are saved to your Frappe profile. Verification will be added later.</small>
                        </label>
                        <label>
                            Mobile number
                            <input
                                type="tel"
                                value={mobile}
                                onChange={event => setMobile(event.target.value)}
                                maxLength={20}
                                placeholder="Add your mobile number"
                            />
                        </label>
                    </div>

                    {message && <div className="wb-user-form-success">{message}</div>}
                    {error && <div className="wb-user-form-error">{error}</div>}

                    <div className="wb-user-form-actions">
                        <button className="wb-user-primary-button" type="submit" disabled={saving}>
                            {saving ? "Saving..." : "Save changes"}
                        </button>
                    </div>
                </form>
            </section>
        </>
    );
}

function PrivacySecurity() {
    return (
        <>
            <div className="wb-user-page-heading">
                <span className="wb-user-eyebrow">ACCOUNT PROTECTION</span>
                <h1>Privacy & Security</h1>
                <p>Manage how your account is protected.</p>
            </div>

            <section className="wb-user-panel">
                <div className="wb-user-security-item">
                    <span className="wb-user-security-icon"><ShieldCheck /></span>
                    <div>
                        <strong>Account security</strong>
                        <p>Your account is managed through WaterBNB authentication.</p>
                    </div>
                    <span className="wb-user-security-status">Protected</span>
                </div>

                <div className="wb-user-security-item">
                    <span className="wb-user-security-icon"><Settings /></span>
                    <div>
                        <strong>Password management</strong>
                        <p>Change your password and manage your login credentials.</p>
                    </div>
                    <a href="/update-password" className="wb-user-secondary-button">
                        Manage
                    </a>
                </div>

                <div className="wb-user-security-item">
                    <span className="wb-user-security-icon"><LogOut /></span>
                    <div>
                        <strong>Sign out</strong>
                        <p>Sign out of your WaterBNB account on this device.</p>
                    </div>
                    <button
                        className="wb-user-secondary-button"
                        onClick={() => {
                            if (window.frappe?.call) {
                                window.frappe.call({
                                    method: "logout",
                                    callback: () => {
                                        window.location.href = "/account";
                                    },
                                });
                            } else {
                                window.location.href = "/account";
                            }
                        }}
                    >
                        Sign out
                    </button>
                </div>
            </section>
        </>
    );
}

function MyBookings({
    bookings,
    loading,
    error,
    onCancel,
    cancellingBooking,
}) {
    const [filter, setFilter] = useState("All");

    const filters = ["All", "Upcoming", "Completed", "Cancelled"];
    const currentDate = new Date().toISOString().slice(0, 10);

    const filteredBookings = bookings.filter(booking => {
        if (filter === "All") return true;

        if (filter === "Upcoming") {
            return (
                ["Pending", "Approved"].includes(booking.status) &&
                booking.check_out >= currentDate
            );
        }

        if (filter === "Completed") {
            return booking.status === "Completed";
        }

        if (filter === "Cancelled") {
            return booking.status === "Cancelled";
        }

        return true;
    });

    function formatDate(value) {
        if (!value) return "—";

        return new Date(`${value}T00:00:00`).toLocaleDateString(
            "en-IN",
            {
                day: "numeric",
                month: "short",
                year: "numeric",
            }
        );
    }

    function formatAmount(value) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(value || 0);
    }

    return (
        <>
            <div className="wb-user-page-heading">
                <span className="wb-user-eyebrow">YOUR TRAVEL</span>
                <h1>My Bookings</h1>
                <p>Keep track of your upcoming stays and booking history.</p>
            </div>

            <div className="wb-user-booking-tabs">
                {filters.map(item => (
                    <button
                        type="button"
                        key={item}
                        className={filter === item ? "active" : ""}
                        onClick={() => setFilter(item)}
                    >
                        {item === "All" ? "All bookings" : item}
                    </button>
                ))}
            </div>

            {error && (
                <div className="wb-user-booking-error">{error}</div>
            )}

            {loading ? (
                <section className="wb-user-panel">
                    <p>Loading your bookings...</p>
                </section>
            ) : filteredBookings.length === 0 ? (
                <section className="wb-user-panel">
                    <div className="wb-user-empty wb-user-bookings-empty">
                        <span className="wb-user-empty-icon">
                        </span>
                        <h3>
                            {bookings.length === 0
                                ? "No bookings yet"
                                : `No ${filter.toLowerCase()} bookings`}
                        </h3>
                        <p>
                            {bookings.length === 0
                                ? "Your reservations will appear here once you book a stay."
                                : "Try another booking filter to see your reservations."}
                        </p>
                        <a
                            href="/properties"
                            className="wb-user-primary-button"
                        >
                            Find your next stay <ArrowUpRight size={16} />
                        </a>
                    </div>
                </section>
            ) : (
                <div className="wb-user-booking-list">
                    {filteredBookings.map(booking => (
                        <article
                            className="wb-user-panel wb-user-booking-card"
                            key={booking.name}
                        >
                            <div className="wb-user-booking-card-main">
                                {booking.cover_image ? (
                                    <img
                                        src={booking.cover_image}
                                        alt={booking.property_title}
                                        className="wb-user-booking-image"
                                    />
                                ) : (
                                    <div className="wb-user-booking-image-placeholder">
                                                </div>
                                )}

                                <div className="wb-user-booking-details">
                                    <h3>{booking.property_title}</h3>
                                    <p>
                                        {booking.city || "WaterBNB property"}
                                    </p>
                                    <span>
                                        {formatDate(booking.check_in)}
                                        {" — "}
                                        {formatDate(booking.check_out)}
                                    </span>
                                    <span>
                                        {booking.number_of_guests} guests
                                    </span>
                                </div>

                                <div className="wb-user-booking-meta">
                                    <strong>
                                        {formatAmount(booking.total_amount)}
                                    </strong>
                                    <span className={`wb-user-booking-status status-${(booking.status || "").toLowerCase()}`}>
                                        {booking.status}
                                    </span>
                                </div>
                            </div>

                            {["Pending", "Approved"].includes(booking.status) && (
                                <div className="wb-user-booking-actions">
                                    <button
                                        type="button"
                                        className="wb-user-secondary-button"
                                        disabled={cancellingBooking === booking.name}
                                        onClick={() => onCancel(booking.name)}
                                    >
                                        {cancellingBooking === booking.name
                                            ? "Cancelling..."
                                            : "Cancel booking"}
                                    </button>
                                </div>
                            )}
                        </article>
                    ))}
                </div>
            )}
        </>
    );
}


function CustomerReviews({ pending, submitted, onRefresh, initialBookingName }) {
    const [selected, setSelected] = useState(null);
    const [ratings, setRatings] = useState({
        host_rating: 0,
        cleanliness_rating: 0,
        property_condition_rating: 0,
    });
    const [reviewText, setReviewText] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const ratingFields = [
        ["host_rating", "Host"],
        ["cleanliness_rating", "Cleanliness"],
        ["property_condition_rating", "Property condition"],
    ];

    function chooseBooking(booking) {
        setSelected(booking);
        setRatings({
            host_rating: 0,
            cleanliness_rating: 0,
            property_condition_rating: 0,
        });
        setReviewText("");
        setError("");
        setSuccess("");
    }

    useEffect(() => {
        if (!initialBookingName || selected?.name === initialBookingName) return;

        const matchingBooking = pending.find(
            booking => booking.name === initialBookingName
        );

        if (matchingBooking) {
            chooseBooking(matchingBooking);
        }
    }, [initialBookingName, pending, selected]);

    function submitReview(event) {
        event.preventDefault();
        if (!selected || saving) return;

        if (Object.values(ratings).some(value => value < 1 || value > 5)) {
            setError("Please rate all three categories.");
            return;
        }

        setSaving(true);
        setError("");

        window.frappe.call({
            method: "waterbnb.api.reviews.submit_property_review",
            args: {
                booking_name: selected.name,
                ...ratings,
                review_text: reviewText,
            },
            callback: response => {
                if (response?.message?.success) {
                    setSuccess("Your review has been submitted.");
                    setSelected(null);
                    setReviewText("");
                    onRefresh?.();
                } else {
                    setError("The review could not be submitted.");
                }
                setSaving(false);
            },
            error: () => {
                setError("Review submission failed. Please try again.");
                setSaving(false);
            },
        });
    }

    function Stars({ field, value, onChange }) {
        return (
            <div className="wb-review-stars" role="group" aria-label={`${field} rating`}>
                {[1, 2, 3, 4, 5].map(number => (
                    <button
                        type="button"
                        key={number}
                        className={number <= value ? "selected" : ""}
                        onClick={() => onChange(number)}
                        aria-label={`${number} out of 5 stars`}
                    >
                        ★
                    </button>
                ))}
            </div>
        );
    }

    return (
        <>
            <div className="wb-user-page-heading">
                <span className="wb-user-eyebrow">YOUR EXPERIENCES</span>
                <h1>My Reviews</h1>
                <p>Share feedback about completed stays and revisit your submitted reviews.</p>
            </div>

            {success && <div className="wb-review-success">{success}</div>}
            {error && <div className="wb-review-error">{error}</div>}

            {selected && (
                <section className="wb-user-panel wb-review-form-panel">
                    <div className="wb-user-panel-heading">
                        <div>
                            <h2>Review your stay</h2>
                            <p>{selected.property_title || selected.property}</p>
                        </div>
                        <button type="button" className="wb-review-close" onClick={() => setSelected(null)}>×</button>
                    </div>

                    <form onSubmit={submitReview}>
                        {ratingFields.map(([field, label]) => (
                            <div className="wb-review-rating-row" key={field}>
                                <strong>{label}</strong>
                                <Stars
                                    field={label}
                                    value={ratings[field]}
                                    onChange={value => setRatings(previous => ({ ...previous, [field]: value }))}
                                />
                            </div>
                        ))}

                        <label className="wb-review-text-label">
                            Written feedback <span>(optional)</span>
                            <textarea
                                value={reviewText}
                                onChange={event => setReviewText(event.target.value)}
                                maxLength={2000}
                                rows={4}
                                placeholder="Tell us about your experience..."
                            />
                        </label>

                        <div className="wb-review-form-actions">
                            <button type="button" className="wb-user-secondary-button" onClick={() => setSelected(null)}>Cancel</button>
                            <button type="submit" className="wb-user-primary-button" disabled={saving}>
                                {saving ? "Submitting..." : "Submit review"}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="wb-user-panel">
                <div className="wb-user-panel-heading">
                    <div>
                        <h2>Awaiting your review</h2>
                        <p>Completed stays you haven't reviewed yet.</p>
                    </div>
                    <span className="wb-review-count">{pending.length}</span>
                </div>

                {pending.length ? (
                    <div className="wb-review-list">
                        {pending.map(booking => (
                            <article className="wb-review-booking" key={booking.name}>
                                {booking.cover_image
                                    ? <img src={booking.cover_image} alt="" />
                                    : <div className="wb-review-image-placeholder" />}
                                <div className="wb-review-booking-info">
                                    <strong>{booking.property_title || booking.property}</strong>
                                    <span>{booking.city || "WaterBNB stay"}</span>
                                    <small>{booking.check_in || "—"} – {booking.check_out || "—"}</small>
                                </div>
                                <button type="button" className="wb-user-primary-button" onClick={() => chooseBooking(booking)}>
                                    Write review
                                </button>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="wb-review-empty">You're all caught up. No pending reviews.</div>
                )}
            </section>

            <section className="wb-user-panel">
                <div className="wb-user-panel-heading">
                    <div>
                        <h2>Submitted reviews</h2>
                        <p>Your feedback from previous stays.</p>
                    </div>
                    <span className="wb-review-count">{submitted.length}</span>
                </div>

                {submitted.length ? (
                    <div className="wb-review-list">
                        {submitted.map(review => (
                            <article className="wb-review-submitted" key={review.name}>
                                <div className="wb-review-submitted-top">
                                    <strong>{review.property_title || review.property}</strong>
                                    <span>★ {Number(review.average_rating || 0).toFixed(1)} / 5</span>
                                </div>
                                <div className="wb-review-category-summary">
                                    <span>Host: {review.host_rating}/5</span>
                                    <span>Cleanliness: {review.cleanliness_rating}/5</span>
                                    <span>Property: {review.property_condition_rating}/5</span>
                                </div>
                                {review.review_text && <p>{review.review_text}</p>}
                                <small>Submitted {review.review_date || ""}</small>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="wb-review-empty">Your submitted reviews will appear here.</div>
                )}
            </section>
        </>
    );
}

export default function UserDashboard() {
    const [user, setUser] = useState(null);
    const [profileLoading, setProfileLoading] = useState(true);
    const [profileError, setProfileError] = useState("");
    const [bookings, setBookings] = useState([]);
    const [bookingStats, setBookingStats] = useState({
        total_bookings: 0,
        upcoming_stays: 0,
        completed_stays: 0,
    });
    const [bookingsLoading, setBookingsLoading] = useState(true);
    const [bookingError, setBookingError] = useState("");
    const [cancellingBooking, setCancellingBooking] = useState(null);

    const [activeSection, setActiveSection] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        const requestedSection = params.get("section");

        return NAV_ITEMS.some(item => item.id === requestedSection)
            ? requestedSection
            : "overview";
    });
    const [requestedBookingName] = useState(() => {
        return new URLSearchParams(window.location.search).get("booking") || "";
    });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [pendingReviews, setPendingReviews] = useState([]);
    const [customerReviews, setCustomerReviews] = useState([]);
    const [reviewPromptDismissed, setReviewPromptDismissed] = useState(false);

    function loadCustomerReviews() {
        if (!window.frappe?.call) return;

        window.frappe.call({
            method: "waterbnb.api.reviews.get_pending_reviews",
            callback: response => setPendingReviews(Array.isArray(response?.message) ? response.message : []),
            error: error => console.error("Pending reviews could not load:", error),
        });

        window.frappe.call({
            method: "waterbnb.api.reviews.get_customer_reviews",
            callback: response => setCustomerReviews(Array.isArray(response?.message) ? response.message : []),
            error: error => console.error("Submitted reviews could not load:", error),
        });
    }

    useEffect(() => {
        if (!window.frappe?.call) {
            setProfileError("Unable to connect to WaterBNB. Please reload the page.");
            setProfileLoading(false);
            return;
        }

        window.frappe.call({
            method: "waterbnb.api.customer.get_customer_profile",
            callback: (response) => {
                if (response?.message) {
                    const profile = response.message;
                    setUser({
                        email: profile.email,
                        name: profile.full_name || profile.email,
                        first_name: profile.first_name || "",
                        last_name: profile.last_name || "",
                        mobile_no: profile.mobile_no || "",
                        image: profile.user_image || "",
                    });
                } else {
                    setProfileError("Unable to load your account information.");
                }
                setProfileLoading(false);
            },
            error: () => {
                setProfileError("Please sign in to access your WaterBNB account.");
                setProfileLoading(false);
            },
        });
    }, []);

    useEffect(() => {
        if (!user?.email) return;

        let active = true;

        window.frappe.call({
            method: "waterbnb.api.customer.get_customer_bookings",
            callback: (response) => {
                if (!active) return;

                if (response?.message) {
                    setBookings(response.message.bookings || []);
                    setBookingStats(response.message.stats || {
                        total_bookings: 0,
                        upcoming_stays: 0,
                        completed_stays: 0,
                    });
                } else {
                    setBookingError("Unable to load your bookings.");
                }

                setBookingsLoading(false);
            },
            error: () => {
                if (!active) return;
                setBookingError("Unable to load your bookings.");
                setBookingsLoading(false);
            },
        });

        return () => {
            active = false;
        };
    }, [user?.email]);

    useEffect(() => {
        if (user?.email) loadCustomerReviews();
    }, [user?.email]);

    function cancelBooking(bookingName) {
        if (!window.confirm(
            "Are you sure you want to cancel this booking?"
        )) return;

        setCancellingBooking(bookingName);
        setBookingError("");

        window.frappe.call({
            method: "waterbnb.api.customer.cancel_customer_booking",
            args: { booking_name: bookingName },
            callback: (response) => {
                const result = response?.message;

                if (result?.success) {
                    setBookings(previous =>
                        previous.map(booking =>
                            booking.name === bookingName
                                ? { ...booking, status: result.status }
                                : booking
                        )
                    );

                    setBookingStats(previous => ({
                        ...previous,
                        upcoming_stays: Math.max(
                            0,
                            previous.upcoming_stays -
                            (
                                bookings.find(
                                    item => item.name === bookingName
                                )?.status === "Pending" ||
                                bookings.find(
                                    item => item.name === bookingName
                                )?.status === "Approved" ? 1 : 0
                            )
                        ),
                    }));
                } else {
                    setBookingError("The booking could not be cancelled.");
                }

                setCancellingBooking(null);
            },
            error: () => {
                setBookingError(
                    "Cancellation failed. Please try again."
                );
                setCancellingBooking(null);
            },
        });
    }

    if (profileLoading) {
        return (
            <div className="wb-user-loading">
                <span>Loading your WaterBNB account...</span>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="wb-user-loading">
                <h2>Sign in to your WaterBNB account</h2>
                <p>{profileError || "Please log in to view your account."}</p>
                <a href="/account?redirect-to=/user">
                    Go to Login
                </a>
            </div>
        );
    }

    function handleProfileSaved(profile) {
        setUser(previous => ({
            ...previous,
            name: profile.full_name || `${profile.first_name} ${profile.last_name}`.trim(),
            first_name: profile.first_name || "",
            last_name: profile.last_name || "",
            mobile_no: profile.mobile_no || "",
            email: profile.email || previous.email,
            image: profile.user_image || previous.image,
        }));
    }

    function handleImageUploaded(image) {
        setUser(previous => ({ ...previous, image }));
    }

    function navigate(section) {
        setActiveSection(section);
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    const activeItem = NAV_ITEMS.find(item => item.id === activeSection);

    return (
        <div className="wb-user-dashboard">
            <header className="wb-user-topbar">
                <a href="/properties" className="wb-user-brand">
                        <span>WaterBNB</span>
                </a>

                <div className="wb-user-topbar-right">
                    <a href="/properties" className="wb-user-explore-link">
                        Explore stays <ArrowUpRight size={15} />
                    </a>

                    <div className="wb-user-topbar-avatar">
                        {user.imagee
                            ? <img src={user.imagee} alt="" />
                            : user.name.charAt(0).toUpperCase()}
                    </div>

                    <button
                        className="wb-user-mobile-toggle"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        aria-label="Toggle navigation"
                    >
                        {mobileMenuOpen ? <X /> : <Menu />}
                    </button>
                </div>
            </header>

            <div className="wb-user-layout">
                <aside className={`wb-user-sidebar ${mobileMenuOpen ? "open" : ""}`}>
                    <div className="wb-user-sidebar-heading">
                        <span>ACCOUNT</span>
                        <strong>My space</strong>
                    </div>

                    <nav className="wb-user-navigation">
                        {NAV_ITEMS.map(item => {
                            const Icon = item.icon;

                            return (
                                <button
                                    key={item.id}
                                    className={`wb-user-nav-item ${activeSection === item.id ? "active" : ""}`}
                                    onClick={() => navigate(item.id)}
                                >
                                    <Icon size={19} />
                                    <span>{item.label}</span>
                                    {activeSection === item.id && <ChevronRight size={16} />}
                                </button>
                            );
                        })}
                    </nav>

                    <div className="wb-user-sidebar-bottom">
                        <a href="/properties" className="wb-user-back-link">
                            Back to WaterBNB
                        </a>
                    </div>
                </aside>

                <main className="wb-user-main">
                    {pendingReviews.length > 0 && !reviewPromptDismissed && (
                        <div className="wb-review-reminder">
                            <div>
                                <strong>You have {pendingReviews.length} stay{pendingReviews.length === 1 ? "" : "s"} to review</strong>
                                <span>Share your experience with the WaterBNB community.</span>
                            </div>
                            <button type="button" onClick={() => navigate("reviews")}>Review now</button>
                            <button type="button" className="wb-review-reminder-dismiss" onClick={() => setReviewPromptDismissed(true)} aria-label="Dismiss reminder">×</button>
                        </div>
                    )}
                    <div className="wb-user-mobile-page-title">
                        <span>MY ACCOUNT</span>
                        <strong>{activeItem?.label || "Overview"}</strong>
                    </div>

                    {activeSection === "overview" && (
                        <Overview user={user} onNavigate={navigate} stats={bookingStats} bookings={bookings} bookingsLoading={bookingsLoading} />
                    )}

                    {activeSection === "personal" && (
                        <PersonalInformation user={user} onProfileSaved={handleProfileSaved} onImageUploaded={handleImageUploaded} onImageRemoved={() => setUser(previous => ({ ...previous, image: "" }))} />
                    )}

                    {activeSection === "privacy" && (
                        <PrivacySecurity />
                    )}

                    {activeSection === "bookings" && (
                        <MyBookings
                            bookings={bookings}
                            loading={bookingsLoading}
                            error={bookingError}
                            onCancel={cancelBooking}
                            cancellingBooking={cancellingBooking}
                        />
                    )}

                    {activeSection === "reviews" && (
                        <CustomerReviews
                            pending={pendingReviews}
                            submitted={customerReviews}
                            onRefresh={loadCustomerReviews}
                            initialBookingName={requestedBookingName}
                        />
                    )}

                    <footer className="wb-user-footer">
                        <span>WaterBNB</span>
                    </footer>
                </main>
            </div>
        </div>
    );
}
