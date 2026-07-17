# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v54.0.0/ before writing any code.

This project is intentionally pinned to SDK 54, three versions behind the
newest published SDK (57), because the Expo Go app actually installable from
the App Store was stuck on its SDK 54 build (version 54.0.2, released
2025-09-23) as of 2026-07-16 — confirmed directly via Apple's iTunes lookup
API (`https://itunes.apple.com/lookup?id=982107779`), not just Expo's own
changelog. Before ever upgrading this project's SDK again: re-run that same
lookup (or check https://expo.dev/changelog) and confirm the App Store
Expo Go version has actually moved up, not just that a newer SDK exists on
npm — "newest SDK published" and "newest SDK Expo Go can run" have been two
very different numbers for this project before.

Also note: jumping SDK versions isn't just a dependency-version bump. The
`expo-router` native-tabs API (`NativeTabs.Trigger.Label`/`.Icon` vs.
standalone `Label`/`Icon` children, `md` vs `androidSrc`+`VectorIcon` for
Android icons), `expo-router`'s theme re-exports vs. `@react-navigation/native`
directly, and `useColorScheme()`'s return type (`'unspecified'` vs. only
`null`/`undefined`) have all changed shape across SDK 54–57. Expect to touch
`src/app/_layout.tsx`, `src/hooks/use-theme.ts`, and
`src/components/app-tabs.tsx` again on the next SDK move.
