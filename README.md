# RLSHarness Policy Lab

[Open the live demo](https://jubinshaikh.github.io/rlsharness-demo/).

Select **Original policies** and run the scan to see two predicate differences. Select **With tenant fix** and run it again to see both predicates match. Each run starts an in-memory PostgreSQL database, applies the sample migrations, verifies both tenants can work with their own documents, and reads the installed policy definitions. Everything runs in the browser using the bundled PGlite engine.

GitHub Pages publishes the root of the `main` branch. The demo uses relative asset paths so it can be served from a project subdirectory. The engine license is included in [engine/LICENSE](engine/LICENSE).
