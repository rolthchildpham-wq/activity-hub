# Security / Compatibility

Firebase security rules, auth, and legacy schemas are live-critical. Do not replace or merge rules blindly, disable access, migrate paths, seed production, or expose secrets. Inventory current rules and root usage, create private backup, test the role matrix in emulator/staging and prepare coordinated rollback.

Expected test identities/roles include anonymous, users A/B, Admin, Umpire, Viewer, sport-scoped grants, revoked accounts, and read-only scoreboard cases. UI hiding is not authorization.

No production writes or Firebase rule changes performed.