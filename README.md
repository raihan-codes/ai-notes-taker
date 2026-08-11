# Local Meet Notes

An installable, local-first Google Meet notetaker. It uses **only** the official Google Meet Media API client path, then runs transcription and note extraction in browser workers. Meeting content remains in local IndexedDB; no AI API key or cloud database is used.

## Reality check

This is not a Meet scraper or bot. Live capture can start only if Google establishes a Meet Media API session after OAuth and the in-meeting consent dialog. Google currently requires the Cloud project, OAuth principal, and every participant to be in the Workspace Developer Preview Program. Encrypted/watermarked, underage, and other ineligible meetings are refused by Google and the app displays that refusal.

## Setup

1. Enroll the project, OAuth user, and test participants in the [Google Workspace Developer Preview Program](https://developers.google.com/workspace/meet/media-api/guides/overview).
2. Enable `meet.googleapis.com` in a Google Cloud project and configure a web OAuth client for the **production HTTPS** origin. Request only `meetings.conference.media.audio.readonly` and `meetings.space.read`.
3. Copy `.env.example` to `.env`, set the client ID, install dependencies with `npm install`, then `npm run build`.
4. Deploy `dist/` to a static HTTPS host and add that exact origin to the OAuth client. The official TypeScript reference client does not work from localhost due to CORS.

The first transcription/model run downloads open model weights to the browser cache. CPU-only operation is functional but may be slow. No transcript is invented if models are unavailable.

## Official Media API client

Google's Apache-2.0 TypeScript reference client is intentionally a git submodule under `vendor/meet-media-api-samples`. Initialize it before building:

```sh
git submodule update --init --recursive
```

The integration adapter imports the reference client's actual `MeetMediaApiClientImpl`; it does not emulate a Meet connection.
