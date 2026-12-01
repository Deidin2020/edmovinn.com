// The development override allows testing with an isolated local database.
// Production requests always go to the owner's API.
export const WEBSITE_API_ORIGIN =
  import.meta.env.DEV && import.meta.env["VITE_WEBSITE_API_ORIGIN"]
    ? String(import.meta.env["VITE_WEBSITE_API_ORIGIN"]).replace(/\/$/, "")
    : "https://api.edmovinn.com";
