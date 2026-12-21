# TVA cards on Yuzi Gallery

The card storefront opens at the site root and at `/#cards`. The existing poster shop is at `/#posters`. TVA cards have their own checkout at ₹170 including delivery. Use `/#card-admin` for seller orders.

## Local preview

Run `node scripts/build.mjs` to build the static site, or use `npx netlify-cli dev` from this directory for both the storefront and the order API. Live ordering requires the configuration below.

## Connect GitHub and Netlify

Import the existing **sandeep-hacks/YuziGallerys** repository into the intended Netlify project using the GitHub provider. Keep the production branch at `main` and review the feature branch through a pull request and Deploy Preview. Netlify takes the build command, publish directory and function directory from `netlify.toml`.

## Enable order storage and seller sign-in

1. Run `supabase/tva_orders.sql` in this store's Supabase SQL Editor.
2. Create the seller's email/password user in Supabase Authentication, then copy its user UUID.
3. Configure the following Netlify function environment variables. Keep the secret key in Netlify.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Server-side Supabase secret key (`sb_secret_…`) |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (`sb_publishable_…`) |
| `TVA_ADMIN_USER_ID` | UUID of the seller's Supabase Auth user |
| `TVA_QR_URL` | Optional approved QR image URL. The default is the QR from the existing poster checkout. |
| `TVA_UPI_ID` | Optional verified UPI ID for the phone's **Open UPI app** button. |

Redeploy after setting the variables. The same order row holds the compressed portrait and the shipping details, so order creation saves both together. The public browser cannot query customer records. Preview deployments should use test Supabase and payment settings. Verify the payee on the QR and UPI ID before taking customer payments.

Customers first save an order, pay by UPI, then open WhatsApp and attach their payment screenshot to a message that includes the order reference. The dashboard displays orders as pending until the seller finds the reference, checks the payment, and selects **Confirm payment**. Screenshots are handled in WhatsApp.

## Replace the combo posters

Set the three entries at the top of `js/tva.jsx`. Each currently points to a placeholder from the existing Marvels gallery. Add an `image` URL to an entry to override its image. Keep the IDs stable for existing orders.
