# Planner architecture
- Convert SVG chair headings to opposite-handed Three.js Y rotations so the shared seating geometry faces the table in both views.
- Use deterministic catalogue candidates and separate camera/audio geometry; AI may select and explain candidates, never invent devices or certified coverage.
- Save before inference and reject stale model responses; applying advice must require explicit user action so reports and exports retain the accepted planning state.
- Keep customer persistence on the self-hosted PHP API and forward only anonymous geometry through a signed server-to-server Cloud request; private backgrounds and contacts never belong in inference.
- Device previews exclude their own camera mesh, use the same optical axis as seat assessment, and fit the native H/V frustum aspect; this prevents lens self-occlusion and misleading coverage.