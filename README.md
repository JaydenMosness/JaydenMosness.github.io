# nocogreenscapes.com

Website for Northern Colorado Greenscapes LLC, a commercial landscaping and snow removal company serving Northern Colorado. Hosted on GitHub Pages at nocogreenscapes.com (see `CNAME`).

## Files

- `index.html`: the home page (about the business, with paths to Commercial and Residential)
- `commercial/index.html`: commercial services, inspections, and the bid request form
- `styles.css`: all styling
- `contactus.html`: redirects old contact links to the home page contact section
- `thanks.html`: thank-you page shown after a bid request is sent
- `residential/index.html`: residential services and the estimate request form
- `portal/`: the staff portal (owner and employee logins, properties, inspections)
- `supabase/`: database setup scripts for the portal
- `image/Logo.png`: logo (also used as the browser tab icon)
- `CNAME`: tells GitHub Pages to serve the site at nocogreenscapes.com

## Contact form

The bid request form posts to Formspree (form `xkjbgdyv`). Requests are emailed to the address on the Formspree account, and past submissions can be viewed by logging in at formspree.io.

## Staff portal

A login-protected area at `/portal/` backed by Supabase. The owner manages properties, employee assignments, and inspections; employees see only the properties assigned to them. Bids and contracts are planned next.
