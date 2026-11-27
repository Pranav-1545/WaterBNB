
import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import {
    ArrowRight,
    Eye,
    EyeOff,
    House,
    LoaderCircle,
    MapPin
} from "lucide-react";

import "./Login.css";

function safeRedirect(value) {
    if (
        value &&
        value.startsWith("/") &&
        !value.startsWith("//") &&
        !value.includes("\\")
    ) {
        return value;
    }

    return "/properties";
}

async function frappeRequest(method, args) {
    const response = await fetch(`/api/method/${method}`, {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
        },
        body: JSON.stringify(args)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.exc || data.exc_type) {
        console.error("Frappe API error:", data);

        let message = data.message || "Something went wrong.";

        if (data._server_messages) {
            try {
                const messages = JSON.parse(data._server_messages);
                message = messages.map(item => {
                    try {
                        return JSON.parse(item).message;
                    } catch {
                        return item;
                    }
                }).filter(Boolean).join(" ") || message;
            } catch {}
        }

        throw new Error(message);
    }

    return data.message;
}

function Login() {
    const params = new URLSearchParams(window.location.search);

    const redirectTo = safeRedirect(
        params.get("redirect-to")
    );

    const [mode, setMode] = useState("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [emailTouched, setEmailTouched] = useState(false);

    const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

    const passwordRules = {
        length: password.length >= 8,
        lowercase: /[a-z]/.test(password),
        uppercase: /[A-Z]/.test(password),
        special: /[^A-Za-z0-9]/.test(password)
    };

    const passwordIsStrong = Object.values(passwordRules).every(Boolean);
    const passwordsMatch = password === confirmPassword;

    function changeMode(nextMode) {
        setMode(nextMode);
        setError("");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");

        if (!emailIsValid) {
            setEmailTouched(true);
            setError("Please enter a valid email address.");
            return;
        }

        if (mode === "signup") {
            if (!name.trim()) {
                setError("Please enter your full name.");
                return;
            }

            if (!passwordIsStrong) {
                setError("Please meet all password requirements.");
                return;
            }

            if (!passwordsMatch) {
                setError("Passwords do not match.");
                return;
            }
        }

        setLoading(true);

        try {
            if (mode === "login") {
                await frappeRequest("login", {
                    usr: email.trim(),
                    pwd: password
                });
            } else {
                if (password !== confirmPassword) {
                    throw new Error("Passwords do not match.");
                }

                await frappeRequest("waterbnb.api.auth.register", {
                    full_name: name.trim(),
                    email: email.trim(),
                    password,
                    confirm_password: confirmPassword
                });
            }

            window.location.assign(redirectTo);

        } catch (err) {
            setError(err.message || "Authentication failed.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth-page">

            <section className="auth-photo">

                <a href="/properties" className="auth-logo">
                    <span><House size={19} /></span>
                    waterbnb
                </a>

                <div className="auth-photo-copy">

                    <div className="auth-eyebrow">
                        <MapPin size={14} />
                        FIND YOUR PLACE
                    </div>

                    <h1>
                        Stay somewhere<br />
                        that feels like<br />
                        <i>your place.</i>
                    </h1>

                    <p>
                        Discover stays, explore new places,
                        and make your next trip count.
                    </p>

                </div>

                <small>Explore freely · Book securely</small>

            </section>

            <section className="auth-side">

                <header>
                    <a className="mobile-logo" href="/properties">
                        <House size={18} /> waterbnb
                    </a>

                    <a href="/properties">
                        Back to exploring
                    </a>
                </header>

                <div className="auth-card">

                    <div className="auth-eyebrow">
                        {mode === "login"
                            ? "WELCOME BACK"
                            : "JOIN WATERBNB"}
                    </div>

                    <h2>
                        {mode === "login"
                            ? "Sign in to continue"
                            : "Create your account"}
                    </h2>

                    <p className="auth-subtitle">
                        {mode === "login"
                            ? "Your next stay is just around the corner."
                            : "Create an account to book stays and become a host."}
                    </p>

                    <div className="auth-tabs">

                        <button
                            type="button"
                            className={mode === "login" ? "selected" : ""}
                            onClick={() => changeMode("login")}
                        >
                            Login
                        </button>

                        <button
                            type="button"
                            className={mode === "signup" ? "selected" : ""}
                            onClick={() => changeMode("signup")}
                        >
                            Sign up
                        </button>

                    </div>

                    <form onSubmit={handleSubmit}>

                        {mode === "signup" && (
                            <label>
                                Full name <span className="required-star">*</span>

                                <input
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    placeholder="Your name"
                                    autoComplete="name"
                                    required
                                />
                            </label>
                        )}

                        <label>
                            Email address <span className="required-star">*</span>

                            <input
                                type="email"
                                value={email}
                                onChange={e => {
                                    setEmail(e.target.value);
                                    setEmailTouched(true);
                                }}
                                onBlur={() => setEmailTouched(true)}
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                            />
                            {emailTouched && email.trim() && !emailIsValid && (
                                <small className="auth-field-error">
                                    Enter a valid email address.
                                </small>
                            )}
                        </label>

                        <label>
                            Password <span className="required-star">*</span>

                            <div className="password-field">

                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    autoComplete={
                                        mode === "login"
                                            ? "current-password"
                                            : "new-password"
                                    }
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(v => !v)}
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword
                                        ? <EyeOff size={17} />
                                        : <Eye size={17} />}
                                </button>

                            </div>

                            {mode === "signup" && (
                                <div className="password-requirements">
                                    <strong>Password must contain:</strong>
                                    {[
                                        [passwordRules.length, "At least 8 characters"],
                                        [passwordRules.lowercase, "One lowercase letter"],
                                        [passwordRules.uppercase, "One uppercase letter"],
                                        [passwordRules.special, "One special character"]
                                    ].map(([valid, text]) => (
                                        <span
                                            className={valid ? "requirement valid" : "requirement"}
                                            key={text}
                                        >
                                            <span>{valid ? "✓" : "○"}</span>
                                            {text}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </label>

                        {mode === "signup" && (
                            <label>
                                Confirm password <span className="required-star">*</span>

                                <input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={e => setConfirmPassword(e.target.value)}
                                    placeholder="Confirm your password"
                                    autoComplete="new-password"
                                    required
                                />

                                {confirmPassword && !passwordsMatch && (
                                    <small className="auth-field-error">
                                        Passwords do not match.
                                    </small>
                                )}

                                {confirmPassword && passwordsMatch && (
                                    <small className="auth-field-success">
                                        Passwords match.
                                    </small>
                                )}
                            </label>
                        )}

                        {error && (
                            <div className="auth-alert error">
                                {error}
                            </div>
                        )}

                        <button
                            className="auth-submit"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <LoaderCircle className="spin" size={17} />
                                    Please wait...
                                </>
                            ) : (
                                <>
                                    {mode === "login"
                                        ? "Login"
                                        : "Create account"}

                                    <ArrowRight size={17} />
                                </>
                            )}
                        </button>

                    </form>

                    <p className="auth-footnote">
                        {mode === "login"
                            ? "New to WaterBNB? Create an account using Sign up."
                            : "Already have an account? Choose Login above."}
                    </p>

                </div>
            </section>

        </main>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <Login />
    </React.StrictMode>
);
