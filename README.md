# Journeyman (working name)

Gulf Coast trade apprenticeships by Coastline Code LLC: shops that need help, people who want to learn a trade.

- Live app (testing): https://biehl11b.github.io/journeyman/
- Admin (shop verification, reports): https://biehl11b.github.io/journeyman/admin.html

## Where things are
- `index.html`, `admin.html`: the built pages that GitHub Pages serves. Don't edit these by hand; build them from `src/`.
- `src/`: app source. `python3 src/build.py` rebuilds `src/dist/index.html` and `src/dist/admin.html`.
- `db/`: Supabase database. `schema.sql` is the full current schema; `002`–`004` are the updates applied to the live project.
- `tests/`: `run_tests.sh` checks every database privacy rule (needs local Postgres 16); `run_e2e.sh` clicks through the whole app as a shop, learner and admin.

All permissions are enforced by the database (row-level security), not the app.
