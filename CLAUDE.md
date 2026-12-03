# Notes for Claude

## Plugin source changes → ask about rebuilding the zip

Each plugin ships as `<Name>.zip` at the repo root, containing the compiled DLL, manifest XML, and `Web/` assets. After any change to a plugin's source (`.cs`, manifest `.xml`, or anything under `Plugin.<Name>/Web/`), the tracked `<Name>.zip` is stale — the DLL inside it predates the source change.

**Always ask the user whether they want the zip rebuilt** before treating a plugin source change as complete. If they say yes:

1. Rebuild the DLL: `build-<Name>.bat` (Release for most plugins, Debug for PilotsView and SnapToOwnship — see `build-deployment-zips.bat` for the per-plugin config).
2. Refresh `<Name>.zip` at the repo root with the new DLL + XML + `Web/` tree. Use `tar.exe --format=zip` (bsdtar — Compress-Archive produces directory entries that Linux unzip extracts as mode 0o000, breaking VRS WebAdmin on Pi/Mono).

## Cutting a GitHub release

Downloads are published as GitHub Releases (one combined release per version, all 11 `<Name>.zip` files attached as assets). The first release is `v1.0.0`; the README's top-of-page "Download & install" pointer links to `/releases/latest`, so it never needs updating per release.

**The release zips are only as current as the last build.** Before tagging, make sure every plugin whose source changed has had its `<Name>.zip` rebuilt (see the section above) and committed — a release just attaches the zips as they exist at that commit.

To cut a new version (bump the version as appropriate — patch for zip refreshes, minor for new plugins/features):

1. Ensure the working tree is clean and all stale zips are rebuilt + committed + pushed.
2. Tag and push:
   ```sh
   git tag -a v1.0.1 -m "VRS Plugins v1.0.1" && git push origin v1.0.1
   ```
3. Create the release with all zips attached (write notes to a temp file first — reuse the previous release's notes as a starting point; they carry a self-contained deploy guide so the Releases page stands alone):
   ```sh
   gh release create v1.0.1 --title "VRS Plugins v1.0.1" --notes-file <notes.md> \
     CustomLinks.zip DeselectAircraft.zip LiveATC.zip LogoMarkers.zip MissingLogos.zip \
     PilotsView.zip RegistrationData.zip SmoothMotion.zip SnapToOwnship.zip StratuxGPS.zip TileServerMBTiles.zip
   ```

Publishing a release is outward-facing — confirm with the user before running `gh release create`.
