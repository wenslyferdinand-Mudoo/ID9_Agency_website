# GA4 — ID9_AGENCY

## Configuration
- Property: `ID9_AGENCY`
- Web stream: `ID9_AGENCY — Website`
- Measurement ID: `G-T2VYJ2CK9M`

## Collection scope
The Google Analytics tag loads only after explicit analytics consent on these ID9 environments:
- Production: `id9-agency-website.vercel.app`
- Vercel Preview deployments whose hostname starts with `id9-agency-website-` and ends with `.vercel.app`
- Local development: `localhost`, `127.0.0.1`, and `[::1]`
- Render Staging hostname: `id9-backend-staging.onrender.com`

Public and `/admin/*` routes are both eligible for measurement after consent. Page-view events include a `page_type` parameter (`public` or `admin`). All tracked events include an `environment` parameter (`production`, `preview`, `localhost`, or `render_staging`) to distinguish test activity from Production activity.

**Render Staging limitation:** the current Render Staging service is a FastAPI backend, not a browser-served website. A browser GA4 tag cannot execute on API responses. The Render hostname is recognized by the environment gate, but browser page/event collection there requires a frontend to be served from that hostname. The Vercel Preview frontend connected to the Render Staging API is measured as `preview`. Server-side events from the FastAPI service would require a separately designed GA4 Measurement Protocol integration and a protected API secret; that is not part of this change.

Unknown hostnames remain excluded.

## Consent and privacy
- No Google Analytics script or event is loaded/sent before explicit consent.
- Refusal is persisted and stops subsequent analytics collection.
- Preferences remain accessible through the persistent privacy-settings control.
- The consent interface is available on public and `/admin/*` routes.
- No contact field values, email addresses, phone numbers, budgets, messages, or outbound URL values are passed as event parameters.
- Advertising storage and advertising personalization signals remain denied.

## Events
| Event | Trigger | Parameters |
| --- | --- | --- |
| `page_view` | React Router route change, including admin routes | `page_title`, sanitized `page_location`, `page_path`, `page_type`, `environment` |
| `contact_form_start` | First focus inside the contact form | `form_id`, `environment` |
| `generate_lead` | Contact API accepts the submission | `method=website_contact_form`, `environment` |
| `whatsapp_click` | Click on a `wa.me` link | `link_type=whatsapp`, `environment` |
| `email_click` | Click on a `mailto:` link | `link_type=email`, `environment` |

## Required GA4 stream setting
Because the frontend sends manual virtual page views for React Router, keep Enhanced Measurement enabled but disable only:
**Page views → Show advanced settings → Page changes based on browser history events**.

This prevents Enhanced Measurement from duplicating the manually sent SPA `page_view` events. Other Enhanced Measurement options can remain enabled.

## Verification
1. Open each browser-served environment in a fresh browser profile.
2. Confirm the privacy banner is displayed and no GA tag request is made before consent.
3. Accept analytics and verify the Google tag request appears.
4. Navigate between public and admin routes and confirm one `page_view` per route, with the correct `page_type` and `environment`.
5. Test contact form start and a successful test submission; confirm `contact_form_start` and `generate_lead` without personal data.
6. Test WhatsApp and email links.
7. Reject analytics or revoke the choice through Privacy settings; confirm subsequent GA events stop.
8. Confirm Preview and localhost events are labeled with their environment and can be distinguished from Production.
9. Verify the Render Staging API limitation separately; do not claim browser collection from a backend-only service.

After `generate_lead` is received, mark it as a Key event in GA4 Admin → Events.

## Privacy note
The consent banner is a technical control, not a substitute for legal review or a complete privacy/cookie policy. Review and publish the site's privacy information before enabling this integration in Production.
