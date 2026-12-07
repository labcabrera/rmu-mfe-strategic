# Architecture

This document describes how rmu-mfe-strategic is built: its architectural style, components, technology and dependencies. It is intended for developers and architects working on or reviewing the project.

## Overview

rmu-mfe-strategic is the part of the RMU Engine web application where a campaign is run between combats. It offers the strategic games kept by rmu-api-strategic, with their members, calendar, experience awards and chronicle; the factions of a game, with their players, characters, NPCs and armory; and the characters, from their creation to their development, health, equipment and magic. A character or a faction also has a market, a workshop and a page for its enchantments.

It is a micro frontend: it has no page of its own. The host application, rmu-mfe-shell, signs the user in, loads this project at runtime and mounts it under the `/strategic` route.

## Architectural style

The project is a Module Federation remote. Webpack builds it as the container `strategic`, with the entry file `strategic-app.js`, which exposes one module, `./StrategicApp`: the React application of `src/App.tsx`. The shell declares the remote and renders that module inside its own layout and router.

React, React DOM, React Router, MUI, Emotion, the OIDC client, i18next and React Query are shared singletons: the remote uses the copies the shell has loaded, so their versions must stay compatible with those of the shell.

Inside the remote the code is organized by feature. Each folder of `src/modules/` holds one area: `games`, `factions` and `characters` have their pages in `list`, `view` and `form` (and `create` for characters), and `chronicle`, `economy` and `enchantments` hold the pages and dialogs of those areas. Every page is loaded on demand as its own chunk. What several features need is in `src/modules/shared/` and `src/modules/services/`.

Some pages show a result before the API computes it, such as the cost of a trait or the outcome of a rest. That logic is kept apart from the components, in pure modules named `*-rules.ts`, which are the ones with unit tests.

Data access, UI components, access checks and translations come from rmu-react-shared-lib. That library is not published to a registry: `package.json` takes it from the sibling checkout, and it is compiled into the bundle of this remote.

## Context

![C4 context](../diagrams/c4-context.svg)

Source: [c4-context.puml](../diagrams/c4-context.puml). The user opens RMU Engine in the shell, which loads this remote. From the browser, the remote calls the RMU APIs with the access token of the user and loads images and translations from rmu-mfe-assets.

## Components

![C4 components](../diagrams/c4-component.svg)

Source: [c4-component.puml](../diagrams/c4-component.puml).

| Component | Responsibility |
| --- | --- |
| Remote entry | Exposes the application to the shell as `strategic/StrategicApp`. |
| Application and routes | Maps each path under `/strategic` to a page and loads it on demand. |
| Game pages | List, view and form of strategic games: members and join requests, calendar, experience awards, tactical games and the chapters of the chronicle. |
| Faction pages | List, view and form of factions: players, characters, NPCs and armory, and their export and import. |
| Character pages | List, creation, view and edit of characters: stats, skills, traits, experience, health, items and magic. |
| Economy pages | Market, workshop and enchantments of a character or a faction. |
| Rule modules | Pure functions the pages use to preview a result before the API computes it. |
| Shared library | UI components, API clients, access checks and translation helpers, bundled into the remote. |

## Technology stack

| Technology | Version | Purpose |
| --- | --- | --- |
| TypeScript | 6 | Language. |
| React | 19 | UI library. |
| MUI | 9 | Component library and theme. |
| React Router | 7 | Routes inside the remote. |
| React Query | 5 | Reading and caching API data in the browser. |
| i18next | 27 | Translations, English and Spanish. |
| Recharts | 3 | Chart of the stats of a character. |
| Webpack | 5 | Build and Module Federation. |
| SWC | 1 | TypeScript and JSX compilation. |
| Vitest | 5 | Unit tests. |
| pnpm | 10 | Package manager. |
| Node.js | 24 | Build runtime. |
| nginx | 1.27 | Serves the built files in the container image. |

## External dependencies

| Dependency | Type | Purpose | Reference |
| --- | --- | --- | --- |
| rmu-mfe-shell | Host application | Signs the user in, provides the layout, the theme and the runtime configuration, and mounts the remote. | [Deployment](../deployment/deployment.md) |
| rmu-react-shared-lib | Library | UI components, API clients and access checks. | [Testing](../development/testing.md) |
| rmu-mfe-assets | Static files | Images and translations. | [Configuration](configuration.md) |
| rmu-api-strategic, rmu-api-core, rmu-api-items, rmu-api-spells, rmu-api-npcs, rmu-api-npc-names, rmu-api-tactical, rmu-api-users, rmu-api-media | REST APIs | Games, factions and characters, catalogs, items, spell lists, NPCs, random names, tactical games, friends and images. | [Integrations](integrations.md) |
| Keycloak | Identity provider | Issues the access token, through the shell. | [Security](security.md) |

## Related decisions

How the frontends of RMU Engine are split and served is described in `docs/architecture/frontends.adoc` of rmu-platform. The project has no architectural decision records of its own under `docs/adr/` yet.
