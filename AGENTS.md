## Agent skills

### Issue tracker

Issues and specs are tracked in GitHub Issues for `loldlm1/juegamuchachon`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the default five triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Use a single-context layout with root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.

### Operator credential defaults

Use a private, readable local `.envrc` as the allowlisted default source for owner and SMTP provisioning through `deployment/configure-defaults.py`; explicit selected-environment overrides take precedence. Follow `deployment/staging/README.md`. Never execute or deploy the raw file, expose its values, reset an existing owner's password/MFA, or infer permission to enable SMTP or production from credential presence. Missing local defaults preserve protected deployed configuration; malformed partial input fails safely. Database, signing and MFA encryption keys retain their separate provisioning.
