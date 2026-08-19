# Security and privacy boundaries

DairyPulse is a private prototype and must remain synthetic-data-only. It is
not a system of record and must not receive credentials, personal information,
farm telemetry, health records, operational exports, or vendor API keys.

If you discover an exposed secret, sensitive file, or a route that accepts or
persists real-world data, do not open a public issue. Immediately revoke the
secret if possible, remove access, and contact the repository owner through a
private GitHub channel. Treat every deployment as a non-production demo until a
separate security and privacy review explicitly changes that status.
