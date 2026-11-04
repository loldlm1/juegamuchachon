# Collect bounded game incidents independently of gameplay

The owner selected a compact correlated browser/server incident timeline, reusable across games in staging and production, so agents can diagnose failures without a complete match replay or a new monitoring dashboard. Capture lightweight incidents automatically, allow detailed traces only in short diagnostic windows, and keep the reporting boundary independent of its destination so Sentry delivery can be added later.

Reports use private operator access, survive restarts and deployments, and retain data for up to seven days with a 50 MB total cap, deleting the oldest first when either bound is reached. Keep credentials and raw game traffic out of reports; operational diagnostics remain distinct from financial records and from the previously excluded administrative change history.

Reporting failures must never interrupt gameplay or settlement. This trades exhaustive replay and unlimited history for bounded production overhead and independent failure handling; the staging-only benchmark collector does not replace this production diagnostic boundary. These are approved design constraints, not a claim that storage, reporting or production deployment has been implemented or authorized.
