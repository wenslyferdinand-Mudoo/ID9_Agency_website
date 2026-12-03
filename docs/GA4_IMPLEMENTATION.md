# GA4 — ID9_AGENCY

## Configuration
- Property: `ID9_AGENCY`
- Web stream: `ID9_AGENCY — Website`
- Measurement ID: `G-T2VYJ2CK9M`

## Collection scope
The Google Analytics tag loads only after explicit analytics consent on:
- Production: `id9-agency-website.vercel.app`
- Vercel Preview deployments whose hostname starts with `id9-agency-website-` and ends with `.vercel.app`

The following are deliberately excluded to protect production data quality and avoid collecting internal activity:
- Render Staging (backend/API service)
- Local development hosts (`localhost`, `127.0.0.1`, `[::1]`)
- All `/admin` routes, including `/admin/login)
- Unknown hostnames

All collected events include an `environment` parameter (`production` or `preview`) so Preview test traffic can be separated from real Production traffic in GA4 reports and explorations.

**Render Staging limitation:** the current Render Staging service is a FastAPI backend, not a browser-served website. A browser GA4 tag cannot execute on API responses. No server-side Measurement Protocol integration is included.

## Consent and privacy
- No Google Analytics script or event is loaded/sent before explicit consent.
- Refusal is persisted and stops subsequent analytics collection.
- Preferences remain accessible through the persistent privacy-settings control on eligible public routes.
- The consent interface and analytics tracker are not rendered/initialized on `/admin/*).
- No contact field values, email addresses, phone numbers, budgets, messages, or outbound URL values are passed as event parameters.
- Advertising storage and advertising personalization signals remain denied.

## Events
| Event | Trigger | Parameters |
| --- | --- | --- |
| `page_view` | React Router public route change | `page_title`, sanitized `page_location`, `page_path`, `page_type=public`, `environment` |
| `contact_form_start` | First focus inside the contact form | `form_id`, `environment` |
| `generate_lead` | Contact API accepts the submission | `method=website_contact_form`, `environment` |
| `whatsapp_click` | Click on a `wa.me` link | `link_type=whatsapp`, `environment` |
| `email_click` | Click on a `mailto:` link | `link_type=email`, `environment` |

## Required GA4 stream setting
Because the frontend sends manual virtual page views for React Router, keep Enhanced Measurement enabled but disable only:
**Page views → Show advanced settings → Page changes based on browser history events**.

This prevents Enhanced Measurement from duplicating the manually sent SPA `page_view` events. Other Enhanced Measurement options can remain enabled.

## Verification
1. On Production and a Vercel Preview, confirm the privacy banner is displayed and no GA tag request is made before consent.
2. Accept analytics and verify the Google tag request appears on both eligible environments.
3. Navigate between public routes and confirm one `page_view` per route with the correct `environment`.
4. Confirm that `/admin/*), localhost, Render Staging and unknown hosts do not load the Google tag or send events.
5. Test contact form start and a successful test submission; confirm `contact_form_start` and `generate_lead` without personal data.
6. Test WhatsApp and email links.
7. Test refusal and revoke the choice through Privacy settings; confirm subsequent GA events stop.
8. Use the `environment` parameter to separate Preview test traffic from Production reporting.

After `generate_lead` is received in Production, mark it as a Key event in GA4 Admin → Events.

## Privacy note
The consent banner is a technical control, not a substitute for legal review or a complete privacy/cookie policy. Review and publish the site's privacy information before enabling this integration in Production.
