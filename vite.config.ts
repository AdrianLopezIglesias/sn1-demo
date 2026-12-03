import { defineConfig } from "vite";
import { sn1_saves_plugin } from "./scripts/vite_saves_plugin";

export default defineConfig({
    base: "/sn1-demo/",
    plugins: [sn1_saves_plugin()],
    server: {
        // Avoid fighting other local Vite instances when 5173 is taken
        strictPort: false,
        watch: {
            // System often hits fs.inotify.max_user_instances (EMFILE on watch).
            // Polling avoids native inotify and keeps HMR working under that cap.
            usePolling: true,
            interval: 300,
            ignored: ["**/node_modules/**", "**/dist/**", "**/.git/**", "**/repomix-output.xml", "**/saves/**"],
        },
    },
});
