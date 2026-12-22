# TVA cards on Yuzi Gallery

The card storefront opens at `/`. The poster shop is at `/posters/`. The ₹170 combo includes one Loki Edition or Custom Photo card and one four-poster Marvel pack. Extra cards cost ₹100 each and extra packs cost ₹30 each. Both card editions and both pack designs can be ordered together. India delivery is included. Each order uses one portrait for all Custom Photo cards.

## Google orders and notifications

The poster checkout keeps its existing integration. TVA orders use Apps Script with a separate private spreadsheet and Drive folder for customer details and portraits.

1. Create a standalone Apps Script project in the store's Google account. Paste `apps-script/TvaOrders.gs` into `Code.gs`.
2. Run `setupTvaOrders` and authorize it. It creates the private sheet and folder, sets the owner email for notifications, generates the server token, and installs a retry trigger. Re-running it preserves the existing configuration.
3. Deploy as a web app that executes as you and allows access to **Anyone**. The handler checks the private token for every request.
4. Set Netlify function variables `TVA_ORDERS_SCRIPT_URL` to the deployed `/exec` URL and `TVA_ORDERS_TOKEN` to the matching script property. Keep the token out of the repo and public frontend. Use separate test resources for previews that take test orders.
5. After checking UPI and matching the WhatsApp screenshot to the order ID, set **Payment status** to **Confirmed** in the TVA Orders tab. New rows include the quantity of each edition and poster pack, plus the private Drive link for custom orders.

Set `TVA_QR_URL` if your verified QR changes. Set `TVA_UPI_ID` to enable opening a UPI app on the customer's phone.

## Build

Run `node scripts/build.mjs` to build the static site and generate the pricing configuration used by the Netlify function. If the offer changes, update `window.tvaOffer` in `js/data.js` and the corresponding Apps Script validation before publishing. Use `npx netlify-cli dev` for the local site and function. Review changes through the pull-request Deploy Preview.
