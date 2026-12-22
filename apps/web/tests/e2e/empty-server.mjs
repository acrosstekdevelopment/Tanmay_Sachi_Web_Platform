// The built site without a database: nothing is published. It runs from the container's copy of the build (see /Dockerfile),
// because two servers on one .next would share their page cache.
import { cpSync } from "node:fs";

const app = ".next/standalone/apps/web";
cpSync(".next/static", `${app}/.next/static`, { recursive: true });
cpSync("public", `${app}/public`, { recursive: true });
Object.assign(process.env, { PORT: process.argv[2], NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "" });
await import(`../../${app}/server.js`);
