import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  LockKeyhole,
  MapPin,
  Ticket
} from "lucide-react";
const API = import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1";
function AdvancedCheckout() {
  const [info] = useState(
    () => JSON.parse(localStorage.getItem("td-checkout") || "null")
  ), [seats, setSeats] = useState([]), [event, setEvent] = useState(), [seconds, setSeconds] = useState(0), [error, setError] = useState(""), [busy, setBusy] = useState(false), [form, setForm] = useState({ name: "", email: "", phone: "" }), navigate = useNavigate();
  const token = localStorage.getItem("td-token");
  useEffect(() => {
    if (!info) return;
    Promise.all([
      fetch(`${API}/events/${info.eventId}`).then((r) => r.json()),
      fetch(`${API}/events/${info.eventId}/seats`).then((r) => r.json())
    ]).then(([e, s]) => {
      if (!e.success || !s.success) throw Error(e.error?.message || s.error?.message || "Reservation details could not be loaded");
      setEvent(e.data);
      setSeats(
        (s.data || []).filter((seat) => info.seats.includes(seat._id))
      );
    }).catch((err) => setError(err.message || "Reservation details could not be loaded"));
  }, [info]);
  useEffect(() => {
    if (!info) return;
    const tick = () => setSeconds(
      Math.max(
        0,
        Math.floor((new Date(info.expiry).getTime() - Date.now()) / 1e3)
      )
    );
    tick();
    const timer = setInterval(tick, 1e3);
    return () => clearInterval(timer);
  }, [info]);
  async function confirm(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await fetch(`${API}/events/${info.eventId}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ seatIds: info.seats, buyerDetails: form })
      });
      const x = await r.json();
      if (!r.ok) throw Error(x.error?.message || "Booking failed");
      localStorage.removeItem("td-checkout");
      navigate(`/bookings/${x.data._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (!info)
    return /* @__PURE__ */ jsxs("main", { className: "checkout", children: [
      /* @__PURE__ */ jsx(Link, { to: "/", children: "\u2190 Browse events" }),
      /* @__PURE__ */ jsx("h1", { children: "No active reservation" })
    ] });
  const total = seats.reduce((n, s) => n + s.price, 0);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs("header", { className: "header", children: [
      /* @__PURE__ */ jsxs(Link, { to: "/", className: "brand", children: [
        /* @__PURE__ */ jsx("i", { children: /* @__PURE__ */ jsx(Ticket, { size: 18 }) }),
        " ",
        "ticketdrop",
        /* @__PURE__ */ jsx("span", { children: "." })
      ] }),
      /* @__PURE__ */ jsxs("nav", { children: [
        /* @__PURE__ */ jsx(Link, { to: "/#discover", children: "Discover" }),
        /* @__PURE__ */ jsx(Link, { to: "/bookings", children: "My tickets" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("main", { className: "checkout advanced-checkout", children: [
      /* @__PURE__ */ jsxs(Link, { to: `/events/${info.eventId}`, className: "back", children: [
        /* @__PURE__ */ jsx(ArrowLeft, { size: 15 }),
        " Change seats"
      ] }),
      /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "SECURE YOUR EXPERIENCE" }),
      /* @__PURE__ */ jsxs("h1", { children: [
        "Almost ",
        /* @__PURE__ */ jsx("em", { children: "there." })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "checkout-intro", children: "Your selected seats are reserved while you complete your details." }),
      /* @__PURE__ */ jsxs("div", { className: "checkout-grid", children: [
        /* @__PURE__ */ jsxs("section", { className: "checkout-card", children: [
          /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "YOUR EVENT" }),
          /* @__PURE__ */ jsx("h2", { className: "checkout-title", children: event?.title || "Loading event\u2026" }),
          /* @__PURE__ */ jsxs("p", { children: [
            /* @__PURE__ */ jsx(CalendarDays, { size: 15 }),
            event && new Date(event.eventDate).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric"
            })
          ] }),
          /* @__PURE__ */ jsxs("p", { children: [
            /* @__PURE__ */ jsx(MapPin, { size: 15 }),
            event?.venue,
            ", ",
            event?.city
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "reservation", children: [
            /* @__PURE__ */ jsx(LockKeyhole, { size: 16 }),
            /* @__PURE__ */ jsx("span", { children: "Reservation expires in" }),
            /* @__PURE__ */ jsxs("strong", { children: [
              Math.floor(seconds / 60),
              ":",
              String(seconds % 60).padStart(2, "0")
            ] })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "checkout-seat-list", children: seats.map((s) => /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("span", { children: [
              s.tier,
              " ",
              /* @__PURE__ */ jsxs("small", { children: [
                "\xB7 ",
                s.seatNumber
              ] })
            ] }),
            /* @__PURE__ */ jsxs("strong", { children: [
              "\u20B9",
              s.price.toLocaleString("en-IN")
            ] })
          ] }, s._id)) }),
          /* @__PURE__ */ jsxs("div", { className: "checkout-sum", children: [
            /* @__PURE__ */ jsx("span", { children: "Simulated checkout total" }),
            /* @__PURE__ */ jsxs("strong", { children: [
              "\u20B9",
              total.toLocaleString("en-IN")
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("form", { className: "summary-card buyer-form", onSubmit: confirm, children: [
          /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "TICKET HOLDER DETAILS" }),
          /* @__PURE__ */ jsx("h2", { children: "Who\u2019s joining?" }),
          /* @__PURE__ */ jsx("p", { className: "form-note", children: "We\u2019ll attach these details to your booking confirmation." }),
          /* @__PURE__ */ jsxs("label", { children: [
            "Full name",
            /* @__PURE__ */ jsx(
              "input",
              {
                required: true,
                minLength: 2,
                autoComplete: "name",
                value: form.name,
                onChange: (e) => setForm({ ...form, name: e.target.value }),
                placeholder: "Name on the ticket"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("label", { children: [
            "Email address",
            /* @__PURE__ */ jsx(
              "input",
              {
                required: true,
                type: "email",
                autoComplete: "email",
                value: form.email,
                onChange: (e) => setForm({ ...form, email: e.target.value }),
                placeholder: "you@example.com"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("label", { children: [
            "Mobile number",
            /* @__PURE__ */ jsx(
              "input",
              {
                required: true,
                type: "tel",
                minLength: 8,
                maxLength: 20,
                autoComplete: "tel",
                value: form.phone,
                onChange: (e) => setForm({ ...form, phone: e.target.value }),
                placeholder: "For event updates"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "payment-note", children: [
            /* @__PURE__ */ jsx("span", { children: "PAYMENT" }),
            /* @__PURE__ */ jsx("strong", { children: "No payment will be taken" }),
            /* @__PURE__ */ jsx("small", { children: "This academic demo confirms tickets without charging money." })
          ] }),
          error && /* @__PURE__ */ jsx("div", { className: "inline-error", children: error }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              className: "button confirm-button",
              disabled: busy || seconds === 0 || seats.length !== info.seats.length || !event,
              children: [
                busy ? "Confirming\u2026" : seconds ? "Confirm booking" : "Reservation expired",
                " ",
                /* @__PURE__ */ jsx(Check, { size: 16 })
              ]
            }
          ),
          /* @__PURE__ */ jsx("p", { className: "fineprint", children: "By confirming, you reserve these tickets under the details above." })
        ] })
      ] })
    ] })
  ] });
}
export {
  AdvancedCheckout as default
};
