import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Search,
  Ticket,
  ArrowLeft,
  Clock3,
  Check,
  LockKeyhole,
  Sparkles
} from "lucide-react";
import AdvancedCheckout from "./checkout";
import Management from "./management.jsx";
const API = import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1";
const colors = [
  "#ec4899",
  "#d97706",
  "#a78bfa",
  "#38bdf8",
  "#818cf8",
  "#2dd4bf"
];
function useEvents() {
  const [data, setData] = useState([]), [error, setError] = useState("");
  useEffect(() => {
    fetch(API + "/events").then((r) => r.json()).then((x) => {
      if (x.success) setData(x.data);
      else setError(x.error?.message || "API error");
    }).catch(
      () => setError(
        "TicketDrop API is offline. Start the backend to explore events."
      )
    );
  }, []);
  return { data, error };
}
function moveHeroArtwork(event) {
  const art = event.currentTarget;
  const bounds = art.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  art.style.setProperty("--tilt-x", `${x * 9}deg`);
  art.style.setProperty("--tilt-y", `${y * -9}deg`);
  art.style.setProperty("--move-x", `${x * 9}px`);
  art.style.setProperty("--move-y", `${y * 9}px`);
  art.style.setProperty("--light-x", `${50 + x * 22}%`);
  art.style.setProperty("--light-y", `${44 + y * 22}%`);
}
function resetHeroArtwork(event) {
  const art = event.currentTarget;
  for (const property of ["--tilt-x", "--tilt-y", "--move-x", "--move-y", "--light-x", "--light-y"])
    art.style.removeProperty(property);
}
function openDiscover() {
  document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" });
}
function Poster({
  event,
  index,
  large = false
}) {
  const artwork = event.posterKey || ["neon-nights", "echoes-of-india", "midnight-laughs", "champions-arena", "starlight-symphony", "futureverse"][index % 6];
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: `poster poster-style-${index % 6} ${large ? "poster-large" : ""}`,
      style: { "--glow": colors[index % colors.length], "--poster-art": `url('/assets/posters/${artwork}.jpg')` },
      children: [
        /* @__PURE__ */ jsx("div", { className: "poster-noise" }),
        /* @__PURE__ */ jsxs("div", { className: "poster-top", children: [
          /* @__PURE__ */ jsx("span", { children: "TICKETDROP / LIVE" }),
          /* @__PURE__ */ jsxs("span", { children: [
            "HYD \xB7 ",
            String(index + 1).padStart(2, "0")
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "poster-art", "aria-hidden": true }),
        /* @__PURE__ */ jsxs("div", { className: "poster-copy", children: [
          /* @__PURE__ */ jsxs("span", { className: "poster-kicker", children: [
            event.eventType || event.genre,
            " \xB7 ",
            new Date(event.eventDate).getFullYear()
          ] }),
          /* @__PURE__ */ jsx("strong", { children: event.title }),
          /* @__PURE__ */ jsx("span", { children: "AN EXPERIENCE TO REMEMBER" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "poster-ring" }),
        /* @__PURE__ */ jsxs("div", { className: "poster-edition", children: [
          "NO. ",
          String(index + 1).padStart(2, "0"),
          /* @__PURE__ */ jsx("b", { children: "\u2726" }),
          " LIVE"
        ] })
      ]
    }
  );
}
function Header() {
  const user = JSON.parse(localStorage.getItem("td-user") || "null");
  return /* @__PURE__ */ jsxs("header", { className: "header", children: [
    /* @__PURE__ */ jsxs(Link, { to: "/", className: "brand", children: [
      /* @__PURE__ */ jsx("i", { children: /* @__PURE__ */ jsx(Ticket, { size: 18 }) }),
      " ",
      "ticketdrop",
      /* @__PURE__ */ jsx("span", { children: "." })
    ] }),
    /* @__PURE__ */ jsxs("nav", { children: [
      /* @__PURE__ */ jsx("a", { href: "/#discover", children: "Discover" }),
      user?.role === "buyer" && /* @__PURE__ */ jsx(Link, { to: "/bookings", children: "My tickets" }),
      user?.role === "organizer" && /* @__PURE__ */ jsx(Link, { to: "/organizer", children: "Organizer" }),
      user?.role === "admin" && /* @__PURE__ */ jsx(Link, { to: "/admin", children: "Admin" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "head-actions", children: [
      user ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("span", { className: "signin", children: [
          user.name,
          " \xB7 ",
          user.role
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            className: "signout",
            onClick: () => {
              localStorage.removeItem("td-token");
              localStorage.removeItem("td-user");
              location.href = "/";
            },
            children: "Sign out"
          }
        )
      ] }) : /* @__PURE__ */ jsx(Link, { className: "signin", to: "/login", children: "Sign in" }),
      /* @__PURE__ */ jsxs(Link, { className: "button button-small", to: "/login", children: [
        user ? "Account" : "Get tickets",
        " ",
        /* @__PURE__ */ jsx(ArrowUpRight, { size: 15 })
      ] })
    ] })
  ] });
}
function Home() {
  const { data, error } = useEvents(), [search, setSearch] = useState(""), [genre, setGenre] = useState("All events");
  const list = data.filter(
    (e) => (genre === "All events" || e.genre === genre) && `${e.title} ${e.venue} ${e.genre}`.toLowerCase().includes(search.toLowerCase())
  );
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Header, {}),
    /* @__PURE__ */ jsxs("main", { children: [
      /* @__PURE__ */ jsxs("section", { className: "hero", children: [
        /* @__PURE__ */ jsx("div", { className: "hero-glow" }),
        /* @__PURE__ */ jsxs("div", { className: "hero-content", children: [
          /* @__PURE__ */ jsxs("div", { className: "eyebrow", children: [
            /* @__PURE__ */ jsx("span", { className: "live-dot" }),
            " THE CITY IS YOURS TO DISCOVER"
          ] }),
          /* @__PURE__ */ jsxs("h1", { children: [
            "Find your next",
            /* @__PURE__ */ jsx("br", {}),
            /* @__PURE__ */ jsx("em", { children: "great moment." })
          ] }),
          /* @__PURE__ */ jsx("p", { children: "Unforgettable nights, front-row energy, and stories you'll tell for years. It all starts here." }),
          /* @__PURE__ */ jsxs("div", { className: "searchbox", children: [
            /* @__PURE__ */ jsx(Search, { size: 20 }),
            /* @__PURE__ */ jsx(
              "input",
              {
                value: search,
                onChange: (e) => setSearch(e.target.value),
                placeholder: "Search events, artists, venues..."
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: openDiscover,
                children: [
                  "Explore ",
                  /* @__PURE__ */ jsx(ArrowRight, { size: 16 })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "hero-proof", children: [
            /* @__PURE__ */ jsxs("div", { className: "proof-avatars", children: [
              /* @__PURE__ */ jsx("b", { children: "R" }),
              /* @__PURE__ */ jsx("b", { children: "A" }),
              /* @__PURE__ */ jsx("b", { children: "S" }),
              /* @__PURE__ */ jsx("b", { children: "+" })
            ] }),
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx("strong", { children: "Good times, guaranteed." }),
              /* @__PURE__ */ jsx("br", {}),
              "Find the event you\u2019ll be talking about."
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "hero-art", role: "button", tabIndex: 0, "aria-label": "Explore the live events lineup", onPointerMove: moveHeroArtwork, onPointerLeave: resetHeroArtwork, onClick: openDiscover, onKeyDown: (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openDiscover(); } }, children: [
          /* @__PURE__ */ jsx("div", { className: "orbit orbit-one" }),
          /* @__PURE__ */ jsx("div", { className: "orbit orbit-two" }),
          /* @__PURE__ */ jsx("span", { className: "hero-art-satellite", "aria-hidden": true }),
          /* @__PURE__ */ jsxs("div", { className: "hero-art-label", children: [
            /* @__PURE__ */ jsxs("span", { children: [
              "THE NIGHT",
              /* @__PURE__ */ jsx("br", {}),
              "IS YOURS"
            ] }),
            /* @__PURE__ */ jsx(Sparkles, { size: 18 })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "hero-art-stamp", children: [
            "TD",
            /* @__PURE__ */ jsx("br", {}),
            "LIVE"
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "hero-art-action", children: ["EXPLORE THE LINEUP", /* @__PURE__ */ jsx(ArrowRight, { size: 13 })] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "hero-index", children: [
          "01 ",
          /* @__PURE__ */ jsx("i", {}),
          " 06"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("section", { className: "discovery", id: "discover", children: [
        /* @__PURE__ */ jsxs("div", { className: "section-top", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "CURATED FOR YOU" }),
            /* @__PURE__ */ jsxs("h2", { children: [
              "Make plans ",
              /* @__PURE__ */ jsx("em", { children: "worth keeping." })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "section-aside", children: [
            "Six one-of-a-kind experiences.",
            /* @__PURE__ */ jsx("br", {}),
            "All happening in Hyderabad."
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "filters", children: [
          [
            "All events",
            "Electronic",
            "Fusion",
            "Comedy",
            "Sports",
            "Classical",
            "Technology",
            "Music",
            "Food & Drink",
            "Art & Culture"
          ].map((x) => /* @__PURE__ */ jsx(
            "button",
            {
              className: genre === x ? "filter active" : "filter",
              onClick: () => setGenre(x),
              children: x
            },
            x
          )),
          /* @__PURE__ */ jsxs("span", { className: "filter-count", children: [
            list.length,
            " EVENTS ",
            /* @__PURE__ */ jsx("i", { children: "\xB7" }),
            " HYDERABAD"
          ] })
        ] }),
        error ? /* @__PURE__ */ jsxs("div", { className: "notice", children: [
          /* @__PURE__ */ jsx("span", { children: "Connection interrupted" }),
          /* @__PURE__ */ jsx("p", { children: error })
        ] }) : list.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "notice", children: [
          /* @__PURE__ */ jsx("span", { children: "No events found" }),
          /* @__PURE__ */ jsx("p", { children: "Try a different search or category." })
        ] }) : /* @__PURE__ */ jsx("div", { className: "event-grid", children: list.map((e) => /* @__PURE__ */ jsx(EventCard, { event: e, index: data.indexOf(e) }, e._id)) })
      ] }),
      /* @__PURE__ */ jsxs("section", { className: "bottom-call", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "eyebrow", children: "YOUR NEXT STORY STARTS HERE" }),
          /* @__PURE__ */ jsxs("h2", { children: [
            "Make the night",
            /* @__PURE__ */ jsx("br", {}),
            /* @__PURE__ */ jsx("em", { children: "count." })
          ] })
        ] }),
        /* @__PURE__ */ jsxs(Link, { className: "button", to: "/#discover", children: [
          "Explore all events ",
          /* @__PURE__ */ jsx(ArrowRight, { size: 17 })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "bottom-orb" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("footer", { children: [
      /* @__PURE__ */ jsxs(Link, { to: "/", className: "brand", children: [
        "ticketdrop",
        /* @__PURE__ */ jsx("span", { children: "." })
      ] }),
      /* @__PURE__ */ jsx("span", { children: "Good nights. Great stories. \xA9 2026 TicketDrop" }),
      /* @__PURE__ */ jsx("a", { href: "/#discover", children: "Find your next event \u2197" })
    ] })
  ] });
}
function EventCard({ event, index }) {
  const price = event.tiers?.length ? Math.min(...event.tiers.map((x) => x.price)) : 0;
  return /* @__PURE__ */ jsxs(Link, { to: `/events/${event._id}`, className: "event-card", children: [
    /* @__PURE__ */ jsxs("div", { className: "card-poster", children: [
      /* @__PURE__ */ jsx(Poster, { event, index }),
      /* @__PURE__ */ jsx("span", { className: "card-arrow", children: /* @__PURE__ */ jsx(ArrowUpRight, { size: 18 }) }),
      /* @__PURE__ */ jsx("span", { className: "demo-tag", children: "DEMO EVENT" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "card-info", children: [
      /* @__PURE__ */ jsxs("div", { className: "card-meta", children: [
        /* @__PURE__ */ jsx("span", { children: event.genre.toUpperCase() }),
        /* @__PURE__ */ jsx("span", { children: new Date(event.eventDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase() })
      ] }),
      /* @__PURE__ */ jsx("h3", { children: event.title }),
      /* @__PURE__ */ jsxs("div", { className: "card-location", children: [
        /* @__PURE__ */ jsx(MapPin, { size: 13 }),
        event.venue,
        ", ",
        event.city
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "card-bottom", children: [
        /* @__PURE__ */ jsx("span", { children: "Tickets from" }),
        /* @__PURE__ */ jsxs("strong", { children: [
          "\u20B9",
          price.toLocaleString("en-IN")
        ] }),
        /* @__PURE__ */ jsx("span", { className: "card-availability", children: "\u25CF ON SALE" })
      ] })
    ] })
  ] });
}
function Detail() {
  const id = useLocation().pathname.split("/")[2] || "", { data } = useEvents(), event = data.find((x) => x._id === id), [seats, setSeats] = useState([]), [selected, setSelected] = useState([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const token = localStorage.getItem("td-token");
  useEffect(() => {
    let active = true;
    const refresh = () => fetch(`${API}/events/${id}/seats`).then((r) => r.json()).then((x) => { if (active && x.success) setSeats(x.data); }).catch(() => { if (active) setMsg("Seat availability could not be refreshed. Check your connection and try again."); });
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => { active = false; clearInterval(timer); };
  }, [id]);
  if (!event)
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(Header, {}),
      /* @__PURE__ */ jsx("div", { className: "loading", children: "Loading your event\u2026" })
    ] });
  const idx = Math.max(0, data.indexOf(event));
  const groups = [...new Set(seats.map((s) => s.tier))];
  const lock = async () => {
    if (!token) {
      location.href = "/login";
      return;
    }
    if (selected.length > 12) {
      setMsg("You can reserve up to 12 seats in one booking.");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`${API}/events/${id}/locks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ seatIds: selected })
      });
      const x = await r.json();
      if (!r.ok) throw Error(x.error?.message);
      localStorage.setItem(
        "td-checkout",
        JSON.stringify({
          eventId: id,
          seats: selected,
          expiry: x.data.lockExpiresAt
        })
      );
      location.href = "/checkout";
    } catch (e) {
      setMsg(e.message);
      setSelected([]);
      fetch(`${API}/events/${id}/seats`).then((r) => r.json()).then((x) => setSeats(x.data || []));
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Header, {}),
    /* @__PURE__ */ jsxs("main", { className: "detail-wrap", children: [
      /* @__PURE__ */ jsxs(Link, { to: "/", className: "back", children: [
        /* @__PURE__ */ jsx(ArrowLeft, { size: 15 }),
        " All events"
      ] }),
      /* @__PURE__ */ jsxs("section", { className: "detail-hero", children: [
        /* @__PURE__ */ jsx(Poster, { event, index: idx, large: true }),
        /* @__PURE__ */ jsxs("div", { className: "detail-copy", children: [
          /* @__PURE__ */ jsxs("div", { className: "eyebrow", children: [
            /* @__PURE__ */ jsx("span", { className: "live-dot" }),
            " ",
            event.genre.toUpperCase(),
            " \xB7 DEMO EVENT"
          ] }),
          /* @__PURE__ */ jsx("h1", { children: event.title }),
          /* @__PURE__ */ jsx("p", { children: event.description }),
          /* @__PURE__ */ jsxs("div", { className: "detail-facts", children: [
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx(CalendarDays, {}),
              new Date(event.eventDate).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric"
              })
            ] }),
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx(MapPin, {}),
              event.venue,
              ", ",
              event.city
            ] }),
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx(Clock3, {}),
              "Doors open at 6:30 PM"
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("section", { className: "seat-section", children: [
        /* @__PURE__ */ jsxs("div", { className: "seat-heading", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "PICK YOUR PERFECT VIEW" }),
            /* @__PURE__ */ jsxs("h2", { children: [
              "Choose your ",
              /* @__PURE__ */ jsx("em", { children: "seats." })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "seat-legend", children: [
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx("i", { className: "available" }),
              "Available"
            ] }),
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx("i", { className: "chosen" }),
              "Selected"
            ] }),
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx("i", { className: "taken" }),
              "Unavailable"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "seat-layout", children: [
          /* @__PURE__ */ jsxs("div", { className: "stage", children: [
            /* @__PURE__ */ jsx("span", { children: "\u2726" }),
            " STAGE / MAIN EVENT ",
            /* @__PURE__ */ jsx("span", { children: "\u2726" })
          ] }),
          groups.map((g, gi) => {
            const tier = event.tiers.find((t) => t.name === g);
            const groupSeats = seats.filter((s) => s.tier === g);
            const seatRows = Array.from({ length: Math.ceil(groupSeats.length / 20) }, (_, row) => groupSeats.slice(row * 20, (row + 1) * 20));
            return /* @__PURE__ */ jsxs("div", { className: "seat-zone", children: [
              /* @__PURE__ */ jsxs("div", { className: "zone-label", children: [
                /* @__PURE__ */ jsx("span", { children: g }),
                /* @__PURE__ */ jsxs("span", { children: [
                  "\u20B9",
                  tier?.price.toLocaleString("en-IN"),
                  " / SEAT"
                ] })
              ] }),
              /* @__PURE__ */ jsx("div", { className: "seat-rows", children: seatRows.map((row, rowIndex) => /* @__PURE__ */ jsxs("div", { className: "seat-row", children: [
                /* @__PURE__ */ jsx("span", { className: "row-label", children: `R${String(rowIndex + 1).padStart(2, "0")}` }),
                /* @__PURE__ */ jsx("div", { className: "seat-grid", children: row.map((s) => /* @__PURE__ */ jsx(
                "button",
                {
                  "aria-label": `${g} seat ${s.seatNumber}, ${s.status}`,
                  title: `${s.seatNumber} \xB7 \u20B9${s.price}`,
                  disabled: s.status === "booked" || s.status === "locked" && s.lockExpiresAt && new Date(s.lockExpiresAt) > /* @__PURE__ */ new Date(),
                  className: `seat ${s.status === "booked" || s.status === "locked" && s.lockExpiresAt && new Date(s.lockExpiresAt) > /* @__PURE__ */ new Date() ? "taken" : ""} ${selected.includes(s._id) ? "chosen" : ""}`,
                  onClick: () => setSelected(
                    (v) => v.includes(s._id) ? v.filter((x) => x !== s._id) : [...v, s._id]
                  )
                },
                s._id
              )) }),
                /* @__PURE__ */ jsx("span", { className: "row-label", children: `R${String(rowIndex + 1).padStart(2, "0")}` })
              ] }, `${g}-${rowIndex}`)) }),
              /* @__PURE__ */ jsxs("div", { className: "seat-row-note", children: [
                "SECTION ",
                String(gi + 1).padStart(2, "0"),
                " ",
                /* @__PURE__ */ jsx("span", { children: "\xB7" }),
                " ",
                groupSeats.length,
                " SEATS"
              ] })
            ] }, g);
          })
        ] }),
        msg && /* @__PURE__ */ jsx("div", { className: "inline-error", children: msg }),
        /* @__PURE__ */ jsxs("div", { className: "selection-bar", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("span", { children: "YOUR SELECTION" }),
            /* @__PURE__ */ jsx("strong", { children: selected.length ? `${selected.length} ${selected.length === 1 ? "seat" : "seats"} selected` : "Choose seats to continue" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "selected-names", children: selected.map((id2) => seats.find((s) => s._id === id2)?.seatNumber).filter(Boolean).join(" \xB7 ") }),
          /* @__PURE__ */ jsx("div", { className: "selection-total", children: selected.length > 0 && /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("small", { children: "ESTIMATED TOTAL" }),
            /* @__PURE__ */ jsxs("strong", { children: [
              "\u20B9",
              selected.reduce(
                (n, id2) => n + (seats.find((s) => s._id === id2)?.price || 0),
                0
              ).toLocaleString("en-IN")
            ] })
          ] }) }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              disabled: !selected.length || busy,
              className: "button",
              onClick: lock,
              children: [
                busy ? "Securing seats\u2026" : "Continue to booking",
                " ",
                /* @__PURE__ */ jsx(ArrowRight, { size: 16 })
              ]
            }
          )
        ] })
      ] })
    ] })
  ] });
}
function Login() {
  const [register, setRegister] = useState(false), [error, setError] = useState("");
  async function demo(email) {
    setError("");
    try {
      const r = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "TicketDrop123!" })
      }), x = await r.json();
      if (!r.ok) throw Error(x.error?.message);
      localStorage.setItem("td-token", x.data.token);
      localStorage.setItem("td-user", JSON.stringify(x.data.user));
      location.href = "/";
    } catch (e) {
      setError(e.message);
    }
  }
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), body = Object.fromEntries(f);
    try {
      const r = await fetch(`${API}/auth/${register ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }), x = await r.json();
      if (!r.ok) throw Error(x.error?.message);
      localStorage.setItem("td-token", x.data.token);
      localStorage.setItem("td-user", JSON.stringify(x.data.user));
      location.href = "/";
    } catch (e2) {
      setError(e2.message);
    }
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Header, {}),
    /* @__PURE__ */ jsxs("div", { className: "auth-page", children: [
      /* @__PURE__ */ jsxs("div", { className: "auth-art", children: [
        /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "YOUR NIGHT, YOUR STORY" }),
        /* @__PURE__ */ jsxs("h2", { children: [
          "Moments that",
          /* @__PURE__ */ jsx("br", {}),
          "stay ",
          /* @__PURE__ */ jsx("em", { children: "with you." })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("form", { className: "auth-form", onSubmit: submit, children: [
        /* @__PURE__ */ jsxs(Link, { className: "back", to: "/", children: [
          /* @__PURE__ */ jsx(ArrowLeft, { size: 15 }),
          " Back home"
        ] }),
        /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "TICKETDROP ACCOUNT" }),
        /* @__PURE__ */ jsx("h1", { children: register ? "Join the guest list." : "Good to see you." }),
        /* @__PURE__ */ jsx("p", { children: register ? "Create an account and find your next great moment." : "Sign in or use a local demo role." }),
        register && /* @__PURE__ */ jsxs("label", { children: [
          "Your name",
          /* @__PURE__ */ jsx(
            "input",
            {
              name: "name",
              required: true,
              minLength: 2,
              placeholder: "How should we call you?"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("label", { children: [
          "Email address",
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "email",
              name: "email",
              required: true,
              placeholder: "you@example.com"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("label", { children: [
          "Password",
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "password",
              name: "password",
              required: true,
              minLength: 8,
              placeholder: "At least 8 characters"
            }
          )
        ] }),
        error && /* @__PURE__ */ jsx("div", { className: "inline-error", children: error }),
        /* @__PURE__ */ jsxs("button", { className: "button auth-submit", children: [
          register ? "Create account" : "Sign in",
          " ",
          /* @__PURE__ */ jsx(ArrowRight, { size: 16 })
        ] }),
        !register && /* @__PURE__ */ jsxs("div", { className: "demo-logins", children: [
          /* @__PURE__ */ jsx("span", { children: "QUICK DEMO ACCESS \xB7 password TicketDrop123!" }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => demo("buyer@ticketdrop.demo"),
              children: "Buyer demo"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => demo("organizer@ticketdrop.demo"),
              children: "Organizer demo"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => demo("admin@ticketdrop.demo"),
              children: "Admin demo"
            }
          )
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            className: "auth-toggle",
            onClick: () => setRegister(!register),
            children: register ? "Already have an account? Sign in" : "New to TicketDrop? Create an account"
          }
        )
      ] })
    ] })
  ] });
}
function Checkout() {
  const [info] = useState(
    () => JSON.parse(localStorage.getItem("td-checkout") || "null")
  ), [time, setTime] = useState(0), [error, setError] = useState("");
  const { data } = useEvents(), event = data.find((e) => e._id === info?.eventId), navigate = useNavigate();
  useEffect(() => {
    if (!info) return;
    const tick = () => setTime(
      Math.max(
        0,
        Math.floor((new Date(info.expiry).getTime() - Date.now()) / 1e3)
      )
    );
    tick();
    const t = setInterval(tick, 1e3);
    return () => clearInterval(t);
  }, [info]);
  async function confirm() {
    try {
      const r = await fetch(`${API}/events/${info.eventId}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("td-token")}`
        },
        body: JSON.stringify({ seatIds: info.seats })
      }), x = await r.json();
      if (!r.ok) throw Error(x.error?.message);
      localStorage.removeItem("td-checkout");
      navigate(`/bookings/${x.data._id}`);
    } catch (e) {
      setError(e.message);
    }
  }
  if (!info)
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(Header, {}),
      /* @__PURE__ */ jsxs("div", { className: "loading", children: [
        "No active reservation. ",
        /* @__PURE__ */ jsx(Link, { to: "/", children: "Explore events" })
      ] })
    ] });
  const seats = info.seats.map((id) => ({ id }));
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Header, {}),
    /* @__PURE__ */ jsxs("main", { className: "checkout", children: [
      /* @__PURE__ */ jsxs(Link, { to: `/events/${info.eventId}`, className: "back", children: [
        /* @__PURE__ */ jsx(ArrowLeft, { size: 15 }),
        " Return to seats"
      ] }),
      /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "ONE LAST STEP" }),
      /* @__PURE__ */ jsxs("h1", { children: [
        "Your night is ",
        /* @__PURE__ */ jsx("em", { children: "waiting." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "checkout-grid", children: [
        /* @__PURE__ */ jsxs("div", { className: "checkout-card", children: [
          /* @__PURE__ */ jsx("div", { className: "checkout-poster", children: event && /* @__PURE__ */ jsx(Poster, { event, index: data.indexOf(event) }) }),
          /* @__PURE__ */ jsxs("div", { className: "checkout-event", children: [
            /* @__PURE__ */ jsx("h2", { children: event?.title || "Your event" }),
            /* @__PURE__ */ jsxs("p", { children: [
              /* @__PURE__ */ jsx(CalendarDays, { size: 15 }),
              event && new Date(event.eventDate).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric"
              })
            ] }),
            /* @__PURE__ */ jsxs("p", { children: [
              /* @__PURE__ */ jsx(MapPin, { size: 15 }),
              event?.venue
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "reservation", children: [
            /* @__PURE__ */ jsx(LockKeyhole, { size: 16 }),
            /* @__PURE__ */ jsx("span", { children: "Seats held for you" }),
            /* @__PURE__ */ jsxs("strong", { children: [
              Math.floor(time / 60),
              ":",
              String(time % 60).padStart(2, "0")
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "summary-card", children: [
          /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "ORDER SUMMARY" }),
          seats.map((s, i) => /* @__PURE__ */ jsxs("div", { className: "summary-seat", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("strong", { children: event?.tiers[0]?.name || "Reserved seat" }),
              /* @__PURE__ */ jsxs("span", { children: [
                "Seat ",
                i + 1,
                " \xB7 Digital ticket"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("strong", { children: [
              "\u20B9",
              event?.tiers[0]?.price.toLocaleString("en-IN")
            ] })
          ] }, s.id)),
          /* @__PURE__ */ jsxs("div", { className: "summary-total", children: [
            /* @__PURE__ */ jsxs("span", { children: [
              "Total ",
              /* @__PURE__ */ jsx("small", { children: "\xB7 simulated checkout, no payment taken" })
            ] }),
            /* @__PURE__ */ jsxs("strong", { children: [
              "\u20B9",
              (event?.tiers[0]?.price || 0) * seats.length
            ] })
          ] }),
          error && /* @__PURE__ */ jsx("div", { className: "inline-error", children: error }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              className: "button confirm-button",
              disabled: !time,
              onClick: confirm,
              children: [
                time ? "Confirm booking" : "Reservation expired",
                " ",
                /* @__PURE__ */ jsx(Check, { size: 16 })
              ]
            }
          ),
          /* @__PURE__ */ jsx("p", { className: "fineprint", children: "Your tickets will be ready as soon as you confirm. No payment is processed." })
        ] })
      ] })
    ] })
  ] });
}
function Bookings() {
  const [items, setItems] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState("");
  useEffect(() => {
    fetch(`${API}/bookings`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("td-token")}` }
    }).then((r) => r.json()).then((x) => { if (!x.success) throw Error(x.error?.message || "Tickets could not be loaded"); setItems(x.data || []); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Header, {}),
    /* @__PURE__ */ jsxs("main", { className: "checkout", children: [
      /* @__PURE__ */ jsx("div", { className: "eyebrow", children: "YOUR GOOD TIMES" }),
      /* @__PURE__ */ jsxs("h1", { children: [
        "My ",
        /* @__PURE__ */ jsx("em", { children: "tickets." })
      ] }),
      error ? /* @__PURE__ */ jsxs("div", { className: "notice", children: [/* @__PURE__ */ jsx("span", { children: "Tickets could not be loaded" }), /* @__PURE__ */ jsx("p", { children: error })] }) : loading ? /* @__PURE__ */ jsx("div", { className: "loading", children: "Loading your tickets…" }) : items.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "notice", children: [
        /* @__PURE__ */ jsx("span", { children: "No tickets yet" }),
        /* @__PURE__ */ jsx("p", { children: "Your next great moment is waiting." }),
        /* @__PURE__ */ jsxs(Link, { className: "button", to: "/#discover", children: [
          "Find an event ",
          /* @__PURE__ */ jsx(ArrowRight, { size: 16 })
        ] })
      ] }) : /* @__PURE__ */ jsx("div", { className: "booking-list", children: items.map((b) => /* @__PURE__ */ jsxs(
        Link,
        {
          to: `/bookings/${b._id}`,
          className: "booking-row",
          children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { children: b.eventId?.title }),
              /* @__PURE__ */ jsxs("small", { children: [
                b.bookingCode,
                " \xB7",
                " ",
                b.seats?.map((s) => s.seatNumber).join(", ")
              ] })
            ] }),
            /* @__PURE__ */ jsxs("strong", { children: [
              "\u20B9",
              b.totalAmount
            ] }),
            /* @__PURE__ */ jsx(ArrowRight, {})
          ]
        },
        b._id
      )) })
    ] })
  ] });
}
function TicketView() {
  const id = useLocation().pathname.split("/")[2] || "", [booking, setBooking] = useState(), [error, setError] = useState(""), [downloading, setDownloading] = useState(false);
  useEffect(() => {
    fetch(`${API}/bookings/${id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("td-token")}` }
    }).then((r) => r.json()).then((x) => { if (!x.success) throw Error(x.error?.message || "Ticket could not be loaded"); setBooking(x.data); }).catch((e) => setError(e.message));
  }, [id]);
  async function downloadTicket() {
    setDownloading(true); setError("");
    try {
      const r = await fetch(`${API}/bookings/${id}/ticket.png`, { headers: { Authorization: `Bearer ${localStorage.getItem("td-token")}` } });
      if (!r.ok) { const x = await r.json().catch(() => ({})); throw Error(x.error?.message || "Ticket download failed"); }
      const blob = await r.blob(), url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = `${booking.bookingCode}-ticket.png`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (e) { setError(e.message); } finally { setDownloading(false); }
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Header, {}),
    /* @__PURE__ */ jsxs("main", { className: "checkout", children: [
      /* @__PURE__ */ jsxs(Link, { to: "/bookings", className: "back", children: [
        /* @__PURE__ */ jsx(ArrowLeft, { size: 15 }),
        " My tickets"
      ] }),
      error && /* @__PURE__ */ jsx("div", { className: "inline-error", children: error }),
      !booking ? !error && /* @__PURE__ */ jsx("div", { className: "loading", children: "Loading ticket\u2026" }) : /* @__PURE__ */ jsxs("div", { className: "ticket-pass", children: [
        /* @__PURE__ */ jsxs("div", { className: "ticket-top", children: [
          /* @__PURE__ */ jsxs("div", { className: "eyebrow", children: [
            "YOUR DIGITAL PASS \xB7 ",
            booking.status.toUpperCase()
          ] }),
          /* @__PURE__ */ jsx("h1", { children: booking.eventId?.title }),
          /* @__PURE__ */ jsxs("p", { children: [
            /* @__PURE__ */ jsx(MapPin, { size: 16 }),
            booking.eventId?.venue,
            ", ",
            booking.eventId?.city
          ] }),
          /* @__PURE__ */ jsxs("p", { children: [
            /* @__PURE__ */ jsx(CalendarDays, { size: 16 }),
            new Date(booking.eventId?.eventDate).toLocaleDateString()
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "ticket-code", children: [
          /* @__PURE__ */ jsx("span", { children: "BOOKING CODE" }),
          /* @__PURE__ */ jsx("strong", { children: booking.bookingCode }),
          /* @__PURE__ */ jsx("div", { className: "ticket-seats", children: booking.seats.map((s) => /* @__PURE__ */ jsxs("span", { children: [
            s.tier,
            /* @__PURE__ */ jsx("b", { children: s.seatNumber })
          ] }, s.seatNumber)) })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "fineprint", children: "Present your booking code at the venue. Your booking is validated against TicketDrop records." }),
        /* @__PURE__ */ jsxs("button", { className: "button ticket-download", disabled: downloading, onClick: downloadTicket, children: [downloading ? "Preparing ticket\u2026" : "Download ticket QR", " ", /* @__PURE__ */ jsx(ArrowRight, { size: 16 })] })
      ] })
    ] })
  ] });
}
function App() {
  const { pathname } = useLocation();
  if (pathname === "/login") return /* @__PURE__ */ jsx(Login, {});
  if (pathname === "/checkout") return /* @__PURE__ */ jsx(AdvancedCheckout, {});
  if (pathname === "/admin") return /* @__PURE__ */ jsx(Management, { role: "admin" });
  if (pathname === "/organizer") return /* @__PURE__ */ jsx(Management, { role: "organizer" });
  if (pathname === "/bookings") return /* @__PURE__ */ jsx(Bookings, {});
  if (pathname.startsWith("/bookings/")) return /* @__PURE__ */ jsx(TicketView, {});
  if (pathname.startsWith("/events/")) return /* @__PURE__ */ jsx(Detail, {});
  return /* @__PURE__ */ jsx(Home, {});
}
export {
  App as default
};
