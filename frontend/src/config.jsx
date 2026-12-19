export const serverUrl = import.meta.env.VITE_SERVER_URL;

if (!serverUrl) {
    console.error("VITE_SERVER_URL is not configured!");
}