---
name: Baileys esbuild externalization
description: @whiskeysockets/baileys must be externalized in esbuild or the server crashes
---

## Rule
`@whiskeysockets/baileys` must always appear in the `external` array in `artifacts/api-server/build.mjs`.

## Why
Baileys uses native modules (protobufjs, bufferutil, etc.) and dynamic requires that cannot be bundled by esbuild. If bundled, the server crashes at startup with `ERR_MODULE_NOT_FOUND: Cannot find package 'protobufjs'`.

## How to apply
In `build.mjs`, the external array must include `"@whiskeysockets/baileys"`. Also keep `"protobufjs"` in external for safety. The import in `whatsapp.ts` uses dynamic `await import("@whiskeysockets/baileys")` at connect-time intentionally to avoid startup cost.
