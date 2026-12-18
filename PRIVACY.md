# Privacy Policy

**Effective date:** December 18, 2026
**App:** CronoBorder (iOS & Android, formerly BorderPulse)
**Contact:** lmbdv50@gmail.com

CronoBorder is a mobile client for a public border wait-time API. The app does not have user accounts, does not ask you to sign in, and does not collect anything you type. This policy describes the limited technical data we process so we can keep the app working.

## What we collect

### 1. Diagnostic data (Sentry)

When the app crashes or hits an unhandled error, we send a crash report to [Sentry](https://sentry.io) so we can fix it. A report contains:

- The stack trace and error message
- App version, build number, and release channel
- Device model, OS name and version, and device locale
- A randomly generated install ID (not linked to you personally)
- Your IP address at the time of the report, which Sentry discards after geolocation — we do not store it

We do **not** send screen content, form input, or any data you have entered.

### 2. Product analytics (PostHog)

We use [PostHog](https://posthog.com) (US region) to understand which screens and features are used. Events contain:

- Screen name and anonymous event name (e.g. `$screen`, `map_viewed`)
- App version, device model, OS version, and locale
- A randomly generated anonymous ID stored on the device

We do **not** track your real-world location, contacts, advertising ID, or any personally identifying information. Analytics are disabled in development builds.

### 3. API requests

The app fetches border wait-time data from our backend at `borderpulse-production.up.railway.app`. Standard server access logs (IP address, timestamp, requested endpoint) are retained for up to 14 days for abuse prevention and then deleted. Apart from wait alerts (below), the backend stores no per-user data.

### 4. Wait alerts (optional)

If you set a wait alert in the app or on cronoborder.com, our backend stores the push address your phone or browser gives us for notifications (an Expo push token or a Web Push subscription), together with the crossing, lane, the wait time you chose, your language, and when the alert was last sent. It is not linked to your name or any account. A one-time alert is deleted once it is sent, or after 24 hours if it never is; a repeating alert is deleted after 30 days. Removing an alert deletes it right away.

### 5. Location (optional)

If you tap **Near me**, the app asks for your location once to sort crossings by distance. Your position stays on your device: it is not sent to our servers or to analytics, and it is not stored.

## What we do NOT collect

- Your name, email, phone number, or any account credentials (we have no accounts)
- Your location — it is used only on your device, when you tap Near me
- Your photos, contacts, calendar, microphone, or camera
- Any advertising identifier (IDFA / GAID)
- Health, financial, or payment information
- Content of anything you type or any files on your device

## How we use this data

Only to:

1. Diagnose and fix crashes and bugs
2. Understand which features are used so we can prioritize improvements
3. Detect and block abuse of the public API

We do **not** sell or rent data, and we do **not** share data with advertisers or data brokers.

## Data sharing

Data is processed by:

- **Sentry** (Functional Software, Inc.) — crash diagnostics. [Sentry's privacy policy](https://sentry.io/privacy/).
- **PostHog** (PostHog Inc., US region) — product analytics. [PostHog's privacy policy](https://posthog.com/privacy).
- **Railway** (Railway Corp.) — hosts the backend API that the app calls.
- **Expo** (650 Industries, Inc.), **Apple** and **Google** — deliver wait-alert notifications to phones. On the website, your browser's own push service delivers them.

These are "sub-processors" acting on our behalf. No other third parties receive data from the app.

## Data retention

- Sentry crash reports: 90 days, then deleted automatically
- PostHog analytics events: 12 months, then deleted automatically
- Backend access logs: 14 days
- Wait alerts: deleted when a one-time alert is sent, after 24 hours (one-time) or 30 days (repeating), or as soon as you remove them

## Your choices

Because there is no account, there is nothing to log into or delete server-side that identifies you. To delete a wait alert, remove it under Settings → Alerts. To stop all analytics and crash reporting from your device, uninstall the app.

If you believe a specific anonymous ID is yours and want it deleted from our analytics, email `lmbdv50@gmail.com` with the ID (Settings → About in the app) and we will remove it within 30 days.

## Children

CronoBorder is not directed to children under 13. We do not knowingly collect data from children. If you believe a child has used the app and want associated anonymous analytics removed, contact us.

## International users

Data is processed in the United States. By using the app you consent to this processing.

## Changes

If we materially change what we collect, we will update the "Effective date" above and note the change in the app's release notes.

## Contact

Questions: **lmbdv50@gmail.com**
