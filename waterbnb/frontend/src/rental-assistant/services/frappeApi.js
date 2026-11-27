const API_BASE = "/api/method/";

export async function frappeRequest(method, args = {}) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(args)) {
        if (value !== undefined && value !== null) {
            params.set(key, typeof value === "object"
                ? JSON.stringify(value)
                : String(value));
        }
    }

    const url = `${API_BASE}${method}?${params.toString()}`;

    const response = await fetch(url, {
        method: "GET",
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok || data.exc || data.exception) {
        throw new Error(
            data.exception ||
            data.message ||
            data.exc ||
            `Frappe API error: ${response.status}`
        );
    }

    return data.message;
}
