1. When an applicant is ready to pay, the server creates a Stripe Checkout Session (server-side) with the application details and amount.
2. The server stores a `payment_request` record in the `applications` table linking to the Checkout Session (e.g., session_id, application_id, status: 'pending').
3. The server returns the session URL to the client which redirects the user to Stripe-hosted Checkout.
4. After payment, Stripe sends a webhook (`checkout.session.completed`) to our webhook endpoint.
5. The webhook verifies the event signature and fetches the session to confirm payment status.
6. On successful payment, the webhook updates the `payment_request` row in the database to `paid` and stores payment metadata.
7. The webhook or a subsequent background job updates the application's `status`/`stage` and appends an entry to the application's timeline.
8. Any failures are recorded, and the application stage remains unchanged or moved to `payment_failed`, with retry instructions shown to the user.
