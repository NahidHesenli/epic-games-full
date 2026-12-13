import { writeFile } from "node:fs/promises";

const configuredOrigin = process.env.NETLIFY_API_ORIGIN?.trim();
if (!configuredOrigin) throw new Error("Set NETLIFY_API_ORIGIN to the deployed HTTPS API origin.");
const api = new URL(configuredOrigin);
if (api.protocol !== "https:" || api.pathname !== "/" || api.search || api.hash || api.username || api.password) {
  throw new Error("NETLIFY_API_ORIGIN must be an HTTPS origin without a path, query or credentials.");
}
if (process.env.VITE_API_URL && process.env.VITE_API_URL !== "/api") {
  throw new Error("Use VITE_API_URL=/api or leave it unset for the Netlify proxy.");
}

const rules = [
  `/api/* ${api.origin}/api/:splat 200!`,
  `/uploads/* ${api.origin}/uploads/:splat 200!`,
  "/* /index.html 200"
];
await writeFile(new URL("../dist/_redirects", import.meta.url), rules.join("\n") + "\n");
