# Integrations

This document describes the external APIs rmu-mfe-strategic consumes. It is intended for developers of the project and of the APIs it calls.

## Overview

The remote calls the RMU APIs from the browser, with synchronous REST requests through the gateway. Every request carries the access token of the signed-in user and the `X-RMU-Client` header, which identifies the browser tab. A `401` triggers one silent renewal of the session and one retry. An error response is turned into an error with the `code` and the message of the API, which the pages show translated.

The calls are functions of rmu-react-shared-lib (`src/api/` in that project), one file per resource. This project holds one API call of its own, the request for a random name in `src/modules/api/npc-random-names.ts`, which uses the HTTP client of the library.

## Consumed APIs

| API | Purpose | Owner | Contract |
| --- | --- | --- | --- |
| rmu-api-strategic | Reads and changes strategic games, their members, join requests, calendar and chronicle; factions and their players and NPCs; characters, with their skills, traits, experience, health and magic; the items they hold, with purchases, sales, transfers, repairs and crafting; and enchantments. Exports and imports characters and factions. | RMU Engine | `docs/apis/provided/rmu-api-strategic-v1.yaml` of rmu-api-strategic. |
| rmu-api-core | Reads realms, races, cultures, professions, skills, skill categories, traits, enumerations, fighting styles, maneuver modifiers and the healing tables. | RMU Engine | `docs/apis/provided/rmu-api-core-v1.yaml` of rmu-api-core. |
| rmu-api-items | Reads the item catalog, the materials and the trading tables. | RMU Engine | `docs/apis/provided/rmu-api-items-v1.yaml` of rmu-api-items. |
| rmu-api-spells | Reads the spell lists. | RMU Engine | `docs/apis/provided/rmu-api-spells-v1.yaml` of rmu-api-spells. |
| rmu-api-npcs | Reads the NPCs of the realm of a game, to add them to a faction. | RMU Engine | `docs/apis/provided/rmu-api-npcs-v1.yaml` of rmu-api-npcs. |
| rmu-api-npc-names | Asks for a random name by race and gender, in the form of a character. | RMU Engine | `openapi.yaml` of rmu-api-npc-names. |
| rmu-api-tactical | Lists the tactical games of a strategic game. | RMU Engine | `docs/apis/provided/rmu-api-tactical-v1.yaml` of rmu-api-tactical. |
| rmu-api-users | Reads the friends of the user, to add them to a game or a faction. | RMU Engine | `docs/apis/provided/rmu-api-users-v1.yaml` of rmu-api-users. |
| rmu-api-media | Lists, uploads and deletes the images of a campaign, used in its games, factions, characters and chronicle. | RMU Engine | `docs/apis/provided/rmu-api-media-v1.yaml` of rmu-api-media. |

None of these contracts is copied to `docs/apis/consumed/`. The types of the requests and responses are written by hand in rmu-react-shared-lib, not generated from the contracts.
