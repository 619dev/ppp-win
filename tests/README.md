# Windows 2.8.5 verification

Use Node.js 22.22 or later to install the locked dependencies with `npm ci`.

```sh
npx tsc --noEmit
npm run test:security
npm run test:attachments
npm run test:media-cache
npm run test:federated-chat
npm run test:i18n
npm run build:win
```

The suites use real cryptography with mocked transport and secret storage. They cover signed message tampering, mutual verification, identity replacement, group epochs and membership, offline catch-up, cache-before-cursor ordering, attachment authorization and eight-language localization for security, account deletion, password recovery and federation. They do not exercise the native Electron secure-storage bridge or replace two-client acceptance.

Use a server with the friendship fixes and compatible clients. Verify add/remove actions on contact profiles, contact refresh after reconnect, and group messaging between members who have yet to verify each other privately. Verify both directions of the password handshake, profile focus refresh, changed-key rejection, group leave/kick and offline recovery manually. Trust records use the existing Windows secure-storage bridge. A green identity badge requires the mutual password handshake. Cached signature flags are never trusted. Legacy unsigned private history is refused after pinning. Group signatures use server-published member keys.

The signed path uses X25519 and Ed25519. Real ML-KEM registration is not implemented. The group attachment suite covers encryption before upload, constrained HTTPS downloads, size limits and tamper rejection. Key recovery depends on retained group key distributions.

## Windows 2.8.5 acceptance

- Install or run the portable executable and confirm `PaperPhonePlus v2.8.5` at the bottom of Profile. Verify the executables against `SHA256SUMS.txt`.
- Verify the green profile check after mutual verification, the group message signature check, the lock for pending decryption and the warning for failed verification.
- Check emoji categories, insertion, recents and stickers. Exercise call controls, QR scanning, language settings, proxy add/delete and the Discover sidebar.
- With a compatible 2.6.7 server, open avatars, Moments, Timeline media and chat attachments. Reopen the app offline and verify cached items. Switch accounts and verify cache isolation. Clear the offline cache from Profile and check that the media is fetched again on reconnect.
- Scroll Timeline, open a post and return to the same position. Upload several images and a video. Verify the filename and progress, disabled selection and publish controls, and recovery from a failed upload.
- Use disposable accounts to verify the default one-year inactivity period and each selectable period. Check that the server removes an expired test account and ends its session. Verify erroneous and valid passwords in the immediate deletion dialog.
- Enable two-factor authentication on a disposable account. Reset the password with a valid six-digit authenticator code, check invalid and expired codes, and verify that the new password works and previous sessions are revoked.

## Federated Timeline acceptance

- Verify the contrast of the Moments and Timeline icons in the Discover sidebar in both themes, at rest and on hover.
- Use two compatible federation-enabled test servers over public HTTPS. Enable publishing on the source and allow the source on the reader. Check that local posts stay local, publicly shared named posts show attribution, and publicly shared anonymous posts hide the author.
- Confirm enabled sources appear automatically and disabled sources disappear after reopening Timeline. Switch feeds, load older remote posts, and confirm remote details are read-only. Verify that the composer hides public sharing when it is disabled or the server lacks federation support.

## Federated contacts and group attachments

- On two compatible HTTPS test servers, send and accept a remote contact request, compare safety numbers, exchange encrypted text, and remove the relationship.
- Invite a remote contact to an existing group and accept under Contacts → Requests. Join via Discover → Scan. Verify membership, text history and removal on both servers. Check that call controls are available for local groups.
- Send an encrypted group image, video, voice clip and file. Verify playback, individual saves, batch downloads, exact byte recovery and the unavailable state when the required key is missing.

## LiveKit 2.26.3 acceptance

- On a compatible server, use two clients to place and receive one-to-one voice and video calls.
- Join a group voice and video meeting. Verify camera and microphone access, device switching, mute and unmute, disconnect, and reconnect.

## Timeline cache and text appearance

Run `npm run test:timeline` with Chrome installed. Set `CHROME_BIN` to the Chrome executable if it differs from the test’s macOS default path. The browser suite checks scroll restoration, cached feed and detail reuse, avoidance of eager video downloads, IndexedDB fallback, cache clearing, black-frame detection and the default federation setting on enabled and disabled servers.

In the app, use Timeline’s refresh button to fetch the current feed. Verify that text appearance unlocks from Profile → Message Privacy and locks again at the configured timeout.

## Video covers and the Message Privacy reminder

- In Timeline and Moments, upload a video with a black opening and a visible scene. Verify the cover uses a visible frame. Upload an entirely black video and verify it can be published with the no-cover message. Check the Timeline placeholder.
- On a server with federated publishing enabled, open a new Timeline post and verify that public federation is checked. Uncheck it and confirm the post stays local.
- Lock text appearance and open Profile. Dismiss the Message Privacy reminder, reopen Profile, and verify it appears again. Choose to hide future reminders and verify that preference persists.

## Federated profiles and conversation regression

The federated chat suite checks the shared conversation controls, presence and expiry behavior against mocked data. For end-to-end acceptance, use two upgraded servers and clients. Open a federated profile from Contacts and the chat header, compare safety numbers, verify identity and confirm remarks stay on the home server. Exchange encrypted attachments, voice notes, stickers and replies. Verify batch saves, read receipts, typing indicators and synchronized expiry on both clients.

## Encrypted call acceptance

The security suite covers legacy call token rejection, signed key delivery, media subscription gating, and encryption, decryption, key rotation, and tamper rejection in the installed LiveKit worker.

On a compatible server with upgraded clients, place a one-to-one voice call and a video call, then join a group meeting. Verify the encrypted indicator, participant joins and leaves, and reconnect behavior. Check that calls end when encryption cannot be established.

## Identity reset acceptance

Use a disposable account on a compatible 2.8.5 server. Reset its identity in the administration console and sign in on Windows. Confirm that any required second factor succeeds before the client installs the new identity and clears cached sender keys. Interrupt and retry sign-in to verify reuse of staged keys. Check the localized enrollment message on a second device with stale keys and verify the new identity with a contact.
