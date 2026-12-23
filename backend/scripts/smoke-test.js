import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const baseUrl = "http://localhost:4000/api/v1";

async function request(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return { response, data };
}

function expectStatus(label, actual, expected) {
  assert.equal(
    actual,
    expected,
    `${label}: expected HTTP ${expected}, got ${actual}`,
  );
  console.log(`PASS ${label} (${actual})`);
}

async function signIn(email, password = "TicketDrop123!") {
  const { response, data } = await request("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  expectStatus(`POST /auth/login ${email}`, response.status, 200);
  return data.data.token;
}

async function run() {
  const health = await request("/health");
  expectStatus("GET /health", health.response.status, 200);

  const testEmail = `smoke-${randomUUID()}@ticketdrop.demo`;
  const registration = await request("/auth/register", {
    method: "POST",
    body: {
      name: "Smoke Test Buyer",
      email: testEmail,
      password: "SmokeTest123!",
    },
  });
  expectStatus("POST /auth/register", registration.response.status, 201);
  await signIn(testEmail, "SmokeTest123!");

  const buyerToken = await signIn("buyer@ticketdrop.demo");
  const organizerToken = await signIn("organizer@ticketdrop.demo");
  const me = await request("/auth/me", { token: buyerToken });
  expectStatus("GET /auth/me", me.response.status, 200);

  const listing = await request("/events?limit=10");
  expectStatus("GET /events", listing.response.status, 200);
  assert.equal(listing.data.data.length, 6, "Expected six demo events");
  const event = listing.data.data[0];

  const search = await request("/events?search=Neon&city=Hyderabad");
  expectStatus(
    "GET /events search and city filters",
    search.response.status,
    200,
  );
  assert.ok(search.data.data.length >= 1);

  const details = await request(`/events/${event._id}`);
  expectStatus("GET /events/:id", details.response.status, 200);
  const inventory = await request(`/events/${event._id}/seats`);
  expectStatus("GET /events/:id/seats", inventory.response.status, 200);

  const candidate = inventory.data.data.find(
    (seat) => seat.status === "available",
  );
  assert.ok(candidate, "No available seat found for concurrency check");

  const [buyerLock, organizerLock] = await Promise.all([
    request(`/events/${event._id}/locks`, {
      method: "POST",
      token: buyerToken,
      body: { seatIds: [candidate._id] },
    }),
    request(`/events/${event._id}/locks`, {
      method: "POST",
      token: organizerToken,
      body: { seatIds: [candidate._id] },
    }),
  ]);
  const lockStatuses = [
    buyerLock.response.status,
    organizerLock.response.status,
  ].sort();
  assert.deepEqual(
    lockStatuses,
    [200, 409],
    "Exactly one concurrent lock must win",
  );
  console.log("PASS POST /events/:id/locks concurrency (one 200, one 409)");

  const winnerToken =
    buyerLock.response.status === 200 ? buyerToken : organizerToken;
  const released = await request(`/locks/${candidate._id}`, {
    method: "DELETE",
    token: winnerToken,
  });
  expectStatus("DELETE /locks/:seatId", released.response.status, 200);

  const secondSeat = inventory.data.data.find(
    (seat) => seat._id !== candidate._id && seat.status === "available",
  );
  assert.ok(secondSeat, "No available seat found for booking check");
  const lock = await request(`/events/${event._id}/locks`, {
    method: "POST",
    token: buyerToken,
    body: { seatIds: [secondSeat._id] },
  });
  expectStatus("POST /events/:id/locks", lock.response.status, 200);

  const confirmed = await request(`/events/${event._id}/bookings`, {
    method: "POST",
    token: buyerToken,
    body: {
      seatIds: [secondSeat._id],
      buyerDetails: {
        name: "Smoke Test Buyer",
        email: testEmail,
        phone: "+15555550123",
      },
    },
  });
  expectStatus("POST /events/:id/bookings", confirmed.response.status, 201);
  const bookingId = confirmed.data.data._id;

  const history = await request("/bookings", { token: buyerToken });
  expectStatus("GET /bookings", history.response.status, 200);
  const bookingDetails = await request(`/bookings/${bookingId}`, {
    token: buyerToken,
  });
  expectStatus("GET /bookings/:id", bookingDetails.response.status, 200);

  const ticket = await request(`/bookings/${bookingId}/ticket.png`, {
    token: buyerToken,
  });
  expectStatus("GET /bookings/:id/ticket.png", ticket.response.status, 200);
  assert.match(ticket.response.headers.get("content-type") || "", /image\/png/);

  const manifest = await request(`/events/${event._id}/manifest.csv`, {
    token: organizerToken,
  });
  expectStatus("GET /events/:id/manifest.csv", manifest.response.status, 200);
  assert.match(manifest.data, /booking_code,seat,event/);

  console.log("All implemented API route smoke checks passed.");
}

run().catch((error) => {
  console.error("API smoke test failed:", error.message);
  process.exitCode = 1;
});
