# Planner architecture
- Convert SVG chair headings to opposite-handed Three.js Y rotations so the shared seating geometry faces the table in both views.
- Use deterministic catalogue candidates and separate camera/audio geometry; AI may select and explain candidates, never invent devices or certified coverage.
- Snapshot anonymous geometry before inference and save owned records before export; reject stale model responses; applying advice must require explicit user action so reports and exports retain the accepted planning state.
- Keep customer persistence on the self-hosted PHP API and forward only anonymous geometry through a signed server-to-server Cloud request; private backgrounds and contacts never belong in inference.
- Device previews exclude their own camera mesh, use the same optical axis as seat assessment, and fit the native H/V frustum aspect; this prevents lens self-occlusion and misleading coverage.
- First-person previews use pointer-driven look without inertia or translation; resize updates projection only, and videobar/display mounting derives from the stored optical height to avoid overlap and unsolicited view resets.
- Use an optional normalized metre polygon as the canonical imported room boundary across scene, analysis, variants and exports; dimensions are extents only, so concave rooms never become rectangular substitutes.
- Keep PDF raster/vector processing in browser workers and DWG decoding on private hosting with an isolated executable; never send source plans to the advisor.

- Keep free planning independent of contact; collect contact only for export, use verified local preview snapshots or owned PHP records, and never simulate server acceptance.
