# Review instructions

TGIANN FiveM resources: Lua 5.4 client and server code (some in `.tlua`, typed Lua; a few resources in TypeScript), React NUI, run on servers with hundreds of players. Each `tgiann-*` folder is one resource. Resources call each other through exports (`tgiann-lib`, `tgiann-phone`, `tgiann-voice` and others, often in another repository): do not guess how an export behaves, cite the call site and say what is assumed.

## What Important means here

- Important: a player-visible break, a client gaining money, items, vehicles or permissions it should not, one player's data reaching other players, a resource error or crash, or a broken rule from "Always check".
- Everything else is a Nit at most. Report at most five Nits per review.
- A behaviour claim needs a `file:line` in the source, not an inference from a name.
- Where a `.tlua` file sits beside a `.lua` of the same name, or at the same path under the resource's `src/` (a cfx-lua-ls project: `src/client/main.tlua` builds `client/main.lua`, `src/fxmanifest.tlua` builds `fxmanifest.lua`), the `.lua` is compiled from it: review the `.tlua`, and report the `.lua` only when it is out of step with its `.tlua`.

## Always check

- Server trust: every net event, callback and NUI callback that changes money, items, vehicles, jobs or permissions validates on the server: `source`, argument type, range and length, ownership, distance from server-side coordinates, job and item. Prices, amounts, item names, coordinates and other players' ids sent by the client are never trusted. A handler a client can fire repeatedly without a per-player lock (double sell, double withdraw) is Important.
- SQL: an oxmysql query built by string concatenation or formatting with player input instead of `?` parameters.
- Server to client sync is one snapshot, then only changed fields, only to the players who need them. Important when broken: a "changed, refetch" event, polling, per-player data sent to `-1`, a whole table resent for one field, constant data resent on a timer, an action response that carries the whole screen instead of `{ ok }`, a countdown driven by server ticks instead of the client clock.
- Client loops: a thread that runs while idle (`Wait(0)`, or a "just in case" `Wait(500)` loop started at resource start) where it could start when the thing begins and stop when it ends.
- Float natives in Lua: an integer literal passed where a native expects a float (`SetEntityHeading`, `SetVehicleHandlingFloat`, `ApplyForceToEntity`, vehicle health setters): `2` must be `2.0`.
- Cleanup: tables keyed by player `source` with no `playerDropped` cleanup; entities, props, blips or zones created with no removal on `onResourceStop`.
- NUI runs on Chromium 144: `alert`, `confirm`, mutation events (`DOMNodeInserted` and friends) and `document.execCommand('copy')` are broken there; `fx_version` `adamant` or `bodacious` too. Player text rendered as HTML (`innerHTML`, `dangerouslySetInnerHTML`) is a security finding.
- A new table with one row per character (a `citizenid`, `cid` or ESX character identifier column) must get a `{ table, column }` line in tgiann-multichar `configs/configDeleteTables.lua` in the same change.
- Fixes go into the code path that owns the behaviour. Report as Important a fix that only hides the symptom: a new thread, timer, retry loop or `Wait(n)` sized to win a race, a one-shot flag or second handler that undoes the first, a nil guard or `pcall` that hides why a value is wrong. Name the function that owns the real fix.

## Do not report

- Timing windows no player flow or client can trigger (two writes in the same millisecond), and missing retry loops, extra locks or second validation layers for them. The owner's rule is one attempt that returns `false` and logs.
- Test items and test recipes in inventory data files.
- Wording in `languages/` files. Only a missing key or a changed `%s` placeholder count is a finding.
- Anything under an `[other]/` folder.
- Build output and binaries: `ui/build/`, `build/assets/`, `*.min.js`, `stream/`, `stream_enhanced/`, images, sounds, lockfiles.
- Style, naming and comments.
