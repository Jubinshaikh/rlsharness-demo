# RLSHarness Policy Lab

[Open the live demo](https://jubinshaikh.github.io/rlsharness-demo/).

[Review your own database before launch](https://jubinshaikh.github.io/rlsharness-demo/preflight.html). On PostgreSQL 17+ run the supplied catalog.sql query in your staging database. It reads public-table policy definitions and effective client-role privileges. Open the resulting JSON on the review page to inspect your configuration, or provide an independently approved export to compare policies and grants across releases. All processing happens in the browser tab. The page also offers a JSON report and a downloadable Python CLI for CI.

The browser accepts raw version 2 catalogs and single-row SQL Editor exports containing a snapshot field. Use Node's built-in test runner to verify the parser and comparison: `node --test tests/preflight.test.mjs`. The CLI wheel in `downloads/` is version 0.3.0 from RLSHarness commit `6cf6bbd`, SHA-256 `6be69345c93731169cb23f241c9ac1585d521326737ff51cbc43e7f7cd0e7b7a`.

Select **Original policies** and run the scan to see two predicate differences. Select **With tenant fix** and run it again to see both predicates match. Each run starts an in-memory PostgreSQL database, applies the sample migrations, verifies both tenants can work with their own documents, and reads the installed policy definitions. Everything runs in the browser using the bundled PGlite engine.

GitHub Pages publishes the root of the `main` branch. The demo uses relative asset paths so it can be served from a project subdirectory. The engine license is included in [engine/LICENSE](engine/LICENSE).
