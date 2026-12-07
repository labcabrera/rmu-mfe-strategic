# Security

This document describes how rmu-mfe-strategic authenticates users, limits what they can do and treats sensitive data. It is intended for developers and security reviewers.

## Overview

The project is a browser application served as static files. It exposes no API and stores nothing on a server. Every protected operation is decided by the API that receives it: what this project hides or disables in the screen is a convenience for the user, not a control.

## Inbound authentication

The container serves public static files and authenticates nobody: the bundle holds no secret and no data.

The user is signed in by the shell, with OpenID Connect against Keycloak, using the Authorization Code flow with PKCE and a public client. The remote does not sign in on its own. It reads the session of the shell through the shared OIDC context.

## Authorization

The APIs decide. The screen follows them in these ways:

| Check | Source | Effect |
| --- | --- | --- |
| Owner of a game | The `access` field the API answers for the signed-in user, or the owner of the game | Shows the actions to delete the game and to change its visibility and its masters. |
| Master of a game | The `access` field of the game | Shows the actions that manage the game, its factions and every character in it. |
| Access to a character or a faction | The `access` field the API answers for the signed-in user | Shows or hides the actions that change or export it. A player changes the characters of the factions they play. |
| Administrator | The `groups` claim of the token, group `rmu-admin` | Counts as owner of every game, and shows the action that recalculates a character. |

An operation the user is not allowed to do is rejected by the API with a `403`, which the page shows.

## Outbound credentials

Requests to the RMU APIs carry the access token of the user as a bearer token. When an API answers `401`, the session is renewed silently once and the request is retried. The token is kept by the OIDC client of the shell. This project does not store it.

## Secrets management

Not applicable. The project has no secrets: its runtime configuration is public and is sent to the browser.

## Sensitive data

| Data | Where it is kept | Notes |
| --- | --- | --- |
| Names of the friends of the user, of the members of a game and of the players of a faction | Memory | Read from rmu-api-users and rmu-api-strategic when a page needs them. |
| Unsaved text of a chapter of the chronicle | Local storage, key `rmu.markdown-draft.chronicle-<chapter id>` | A draft kept so that closing the tab does not lose it. It stays in the browser until the chapter is saved or the draft is discarded. |
| Display preferences: skills as a table, the view of a list, the filter panel and the mode of the text editor | Local storage | Preferences of the browser, with no personal data. |
| Exported characters and factions | A file the browser downloads | The user asks for it. The file holds the whole character or faction. |

API responses are cached in memory by React Query and are lost when the page is closed.

## API security profile

Frontend-to-backend: a browser application that calls the APIs with the token of the signed-in user, obtained with Authorization Code and PKCE. No exceptions are recorded.
