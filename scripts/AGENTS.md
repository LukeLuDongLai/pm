# Server scripts

`start.sh` runs `docker compose up --build --detach`. `stop.sh` runs `docker compose down`, which removes the app container and its network and preserves the named SQLite volume. Both use Bash and resolve the Compose file relative to the script, so they can be called from any working directory.

The app is published at `http://127.0.0.1:8000`. After startup, `GET /api/health` confirms readiness. The lifecycle was verified on macOS. The user waived the Linux lifecycle check.
