# Configuration

This document describes how rmu-mfe-strategic is configured and lists every configuration variable it reads. It is intended for developers and for whoever deploys the project.

## Configuration sources

No address is compiled into the bundle. The code reads its settings from `window.__RMU_CONFIG__`, an object a small script, `env-config.js`, sets before the application runs. Webpack rewrites every `process.env.<KEY>` of this project and of the shared library into a read of that object, for the keys listed in `public/env-config.template.js`.

Which `env-config.js` applies depends on where the remote runs:

1. Inside the shell, which is how users reach it, the `env-config.js` of the shell applies. The values of this project are not read.
2. In the container image, nginx renders `env-config.js` from `public/env-config.template.js` with the `RMU_` environment variables of the container, when it starts.
3. In the dev server, `/env-config.js` is generated from `.env.<mode>` and then `.env`.

A key that is not set is an empty string.

The comments of `.env.example` say its values apply when the remote is opened on its own at `http://localhost:8082`. The project has no page of its own, so that address shows no application: in practice only the first source matters to a user.

## Profiles and environments

The project has no profiles. The same image runs in every environment and only the environment variables of the containers change. In the stack of rmu-platform every address is a path of the gateway, such as `/api/strategic/v1`, so the values are the same in every environment. Locally, `.env` is copied from `.env.example`.

## Secrets

The project has no secrets. Everything in `env-config.js` is sent to the browser, so only public values belong there.

## Configuration variables

Runtime variables, read in the browser:

| Name | Description | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- | --- |
| `RMU_MFE_ASSETS_URI` | Base URL of the static images and translations. | URI | Yes | - | No |
| `RMU_MFE_MEDIA_URI` | Base URL of the images uploaded by users. | URI | No | `/media/` | No |
| `RMU_API_STRATEGIC_URI` | Base URL of rmu-api-strategic, version segment included. | URI | Yes | - | No |
| `RMU_API_CORE_URI` | Base URL of rmu-api-core, version segment included. | URI | Yes | - | No |
| `RMU_API_ITEMS_URI` | Base URL of rmu-api-items, version segment included. | URI | Yes | - | No |
| `RMU_API_SPELLS_URI` | Base URL of rmu-api-spells, version segment included. | URI | Yes | - | No |
| `RMU_API_NPCS_URI` | Base URL of rmu-api-npcs, version segment included. | URI | Yes | - | No |
| `RMU_API_NPC_NAMES_URI` | Base URL of rmu-api-npc-names, version segment included. | URI | Yes | - | No |
| `RMU_API_TACTICAL_URI` | Base URL of rmu-api-tactical, version segment included. | URI | Yes | - | No |
| `RMU_API_USERS_URI` | Base URL of rmu-api-users, version segment included. | URI | Yes | - | No |
| `RMU_API_MEDIA_URI` | Base URL of rmu-api-media, version segment included. | URI | Yes | - | No |
| `RMU_API_ATTACK_TABLES_URI` | Base URL of rmu-api-attack-tables. Listed because the shared library reads it; this project does not call that API. | URI | No | - | No |

Every key the shared library reads must be listed in `public/env-config.template.js`, also when this project does not use it: a key that is missing there is not rewritten by webpack and fails in the browser.

Build and development variables:

| Name | Description | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- | --- |
| `PORT` | Port of the dev server. | Integer | No | `8082` | No |
