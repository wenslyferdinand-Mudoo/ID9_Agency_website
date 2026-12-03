# GA4 — ID9_AGENCY

## Configuration
- Property: `ID9_AGENCY`
- Web stream: `ID9_AGENCY — Website`
- Measurement ID: `G-16472299190`
- Production hostname: `id9-agency-website.vercel.app`

The frontend loads Google Analytics only on the exact production hostname and only after a visitor accepts analytics in the privacy preferences banner. Preview, Staging, localhost, and `/admin/*` are excluded.

## Events
| Event | Trigger | Parameters |
| --- | --- | --- |
| `page_view` | React Router public route change | `page_title`, sanitized `page_location`, `page_path` |
| `contact_form_start` | First focus inside the contact form | `form_id` |
| `generate_lead` | Contact API accepts the submission | `method=website_contact_form` |
| `whatsapp_click` | Click on a `wa.me` link | `link_type=whatsapp` |
| `email_click` | Click on a `mailto:` link | `link_type=email` |

No contact field values, email addresses, phone numbers, budgets, messages, or outbound URL values are passed as event parameters.

## Required GA4 stream setting
Because the frontend sends manual virtual page views for React Router, keep Enhanced Measurement enabled but disable only:
**Page views → Show advanced settings → Page changes based on browser history events**.

This prevents Enhanced Measurement from duplicating the manually sent SPA `page_view` events. Other Enhanced Measurement options can remain enabled.

## Verification
1. Open the production site in a fresh browser profile.
2. Confirm the privacy banner is displayed and no GA tag request is made before consent.
3. Accept analytics and verify the Google tag request appears.
4. Navigate between public routes and confirm one `page_view` per route in GA4 DebugView.
5. Test contact form start and a successful test submission; confirm `contact_form_start` and `generate_lead` without personal data.
6. Test WhatsApp and email links.
7. Reject analytics or revoke the choice through Privacy settings; confirm subsequent GA events stop.
8. Confirm Preview/Staging and `/admin/*` do not emit analytics events.

After `generate_lead` is received, mark it as a Key event in GA4 Admin → Events.

## Privacy note
The consent banner is a technical control, not a substitute for legal review or a complete privacy/cookie policy. Review and publish the site's privacy information before enabling this integration in Production.
