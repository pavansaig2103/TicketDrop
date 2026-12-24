import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Download, MapPin, Plus, Save, Ticket, X } from "lucide-react";
import "./management.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1";
const token = () => localStorage.getItem("td-token");
const emptyForm = () => ({ title: "", eventType: "Live Event", description: "", city: "Hyderabad", venue: "", genre: "Electronic", duration: "3 hours", eventDate: "", tiers: [
  { name: "VIP", price: 3999, totalSeats: 60 },
  { name: "Premium", price: 1999, totalSeats: 120 },
  { name: "General Admission", price: 899, totalSeats: 240 },
] });

async function responseData(response) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.success) throw new Error(payload.error?.message || "The request could not be completed.");
  return payload.data;
}

function localDateValue(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function Management({ role }) {
  const admin = role === "admin";
  const user = JSON.parse(localStorage.getItem("td-user") || "null");
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${token()}` };
      const [result, people] = await Promise.all([
        fetch(`${API}/events/manage`, { headers }),
        admin ? fetch(`${API}/auth/users`, { headers }) : Promise.resolve(null),
      ]);
      setEvents(await responseData(result));
      if (people) setUsers(await responseData(people));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const totals = useMemo(() => events.reduce((sum, event) => ({
    published: sum.published + (event.status === "published" ? 1 : 0),
    pending: sum.pending + (event.status === "pending" ? 1 : 0),
    tickets: sum.tickets + (event.sales?.tickets || 0),
    gross: sum.gross + (event.sales?.gross || 0),
  }), { published: 0, pending: 0, tickets: 0, gross: 0 }), [events]);

  function startCreate() {
    setEditing("new");
    setForm(emptyForm());
    setError("");
    setNotice("");
  }

  function startEdit(event) {
    setEditing(event._id);
    setForm({
      title: event.title,
      eventType: event.eventType || event.genre,
      description: event.description,
      city: event.city,
      venue: event.venue,
      genre: event.genre,
      duration: event.duration || "3 hours",
      eventDate: localDateValue(event.eventDate),
      tiers: event.tiers.map(({ name, price, totalSeats }) => ({ name, price, totalSeats })),
    });
    setError("");
    setNotice("");
  }

  async function saveEvent(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const body = { ...form, eventDate: new Date(form.eventDate).toISOString(), tiers: form.tiers.map((tier) => ({ ...tier, price: Number(tier.price), totalSeats: Number(tier.totalSeats) })) };
    try {
      await responseData(await fetch(editing === "new" ? `${API}/events` : `${API}/events/${editing}`, {
        method: editing === "new" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify(body),
      }));
      setEditing(null);
      setNotice(editing === "new" && !admin ? "Event submitted. An admin can publish it after review." : "Event details saved to MongoDB.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(event, status) {
    setBusyId(event._id);
    setError("");
    setNotice("");
    try {
      await responseData(await fetch(`${API}/events/${event._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ status }),
      }));
      setNotice(`${event.title} is now ${status}.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  async function downloadManifest(event) {
    setBusyId(event._id);
    setError("");
    try {
      const response = await fetch(`${API}/events/${event._id}/manifest.csv`, { headers: { Authorization: `Bearer ${token()}` } });
      if (!response.ok) await responseData(response);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-attendees.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  async function setUserRole(member, role) {
    setBusyId(member._id);
    setError("");
    setNotice("");
    try {
      const updated = await responseData(await fetch(`${API}/auth/users/${member._id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ role }),
      }));
      setUsers((current) => current.map((item) => item._id === updated._id ? updated : item));
      setNotice(`${updated.email} now has the ${updated.role} role. They need to sign in again to apply it.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  function changeTier(index, key, value) {
    setForm((current) => ({ ...current, tiers: current.tiers.map((tier, row) => row === index ? { ...tier, [key]: value } : tier) }));
  }

  if (!user || user.role !== role) return <><header className="header"><Link className="brand" to="/"><i><Ticket size={18} /></i> ticketdrop<span>.</span></Link><nav><Link to="/">Discover</Link></nav></header><main className="checkout"><h1>Sign in with the {role} demo account.</h1><Link className="button" to="/login">Open sign in <ArrowRight size={16} /></Link></main></>;

  return <>
    <header className="header"><Link className="brand" to="/"><i><Ticket size={18} /></i> ticketdrop<span>.</span></Link><nav><Link to="/">Discover</Link>{!admin && <Link to="/bookings">My tickets</Link>}</nav><div className="head-actions"><span className="signin">{user.name} · {role}</span><button className="signout" onClick={() => { localStorage.removeItem("td-token"); localStorage.removeItem("td-user"); location.href = "/"; }}>Sign out</button></div></header>
    <main className="management-page">
      <Link className="back" to="/"><ArrowLeft size={15} /> Back to TicketDrop</Link>
      <div className="management-title-row"><div><div className="eyebrow">TICKETDROP · {role.toUpperCase()} CONSOLE</div><h1>{admin ? "Platform control." : "Your event desk."}</h1><p>{admin ? "Review events, keep listings accurate, and track platform-wide ticket sales." : "Create events and keep your venue, schedule, ticket tiers, and attendees up to date."}</p></div><button className="button" onClick={startCreate}><Plus size={16} /> Create event</button></div>
      <section className="management-stats">
        <article><span>{admin ? "LIVE LISTINGS" : "YOUR LIVE EVENTS"}</span><strong>{totals.published}</strong><small>Published and bookable</small></article>
        <article><span>{admin ? "AWAITING REVIEW" : "IN REVIEW"}</span><strong>{totals.pending}</strong><small>Events waiting for approval</small></article>
        <article><span>CONFIRMED TICKETS</span><strong>{totals.tickets}</strong><small>From completed demo bookings</small></article>
        <article><span>GROSS BOOKINGS</span><strong>₹{totals.gross.toLocaleString("en-IN")}</strong><small>Simulated checkout value</small></article>
      </section>
      {notice && <div className="management-notice"><Check size={16} /> {notice}</div>}
      {error && <div className="management-error">{error}</div>}
      {admin && <section className="user-management"><div className="management-list-head"><div><span className="eyebrow">ACCOUNT ACCESS</span><h2>Users</h2></div><span>{users.length} accounts</span></div>{loading ? <div className="management-empty">Loading users…</div> : <div className="user-table">{users.map((member) => <div className="user-row" key={member._id}><div><strong>{member.name}</strong><span>{member.email}</span></div><span className="user-created">Joined {new Date(member.createdAt).toLocaleDateString("en-IN")}</span><select aria-label={`Role for ${member.email}`} value={member.role} disabled={busyId === member._id} onChange={(event) => setUserRole(member, event.target.value)}><option value="buyer">Buyer</option><option value="organizer">Organizer</option><option value="admin">Admin</option></select></div>)}</div>}</section>}
      <div className="management-list-head"><div><span className="eyebrow">DATABASE EVENTS</span><h2>{admin ? "All events" : "Managed by you"}</h2></div><span>{events.length} {events.length === 1 ? "event" : "events"}</span></div>
      {loading ? <div className="management-empty">Loading events from MongoDB…</div> : events.length === 0 ? <div className="management-empty"><strong>No events yet</strong><span>Create your first event to start building the listing.</span><button className="button" onClick={startCreate}><Plus size={15} /> Create an event</button></div> : <div className="management-events">{events.map((event) => <article className="management-event" key={event._id}>
        <div className="management-event-cover" style={{ "--management-poster": `url('/assets/posters/${event.posterKey || ({ Electronic: "neon-nights", Fusion: "echoes-of-india", Comedy: "midnight-laughs", Sports: "champions-arena", Classical: "starlight-symphony", Technology: "futureverse", Music: "rooftop-rhythm", "Food & Drink": "deccan-night-bazaar", "Art & Culture": "glow-state" })[event.genre] || "neon-nights"}.jpg')` }}><span className={`status-pill status-${event.status}`}>{event.status}</span></div>
        <div className="management-event-body"><div className="management-event-title"><div><span className="eyebrow">{event.genre} · {event.city}</span><h3>{event.title}</h3><p><MapPin size={14} /> {event.venue} <span>·</span> <CalendarDays size={14} /> {new Date(event.eventDate).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p></div><button className="manage-edit" onClick={() => startEdit(event)}>Edit event</button></div>
          <div className="management-event-metrics"><div><span>Confirmed bookings</span><strong>{event.sales?.bookings || 0}</strong></div><div><span>Tickets sold</span><strong>{event.sales?.tickets || 0}</strong></div><div><span>Gross</span><strong>₹{(event.sales?.gross || 0).toLocaleString("en-IN")}</strong></div><div><span>Capacity</span><strong>{event.tiers.reduce((sum, tier) => sum + tier.totalSeats, 0).toLocaleString("en-IN")}</strong></div></div>
          <div className="management-event-actions"><div className="management-tier-chips">{event.tiers.map((tier) => <span key={tier.name}>{tier.name} · ₹{tier.price.toLocaleString("en-IN")} · {tier.totalSeats} seats</span>)}</div><div className="management-buttons"><button className="quiet-button" disabled={busyId === event._id} onClick={() => downloadManifest(event)}><Download size={14} /> Attendee CSV</button>{admin && event.status === "pending" && <button className="approve-button" disabled={busyId === event._id} onClick={() => changeStatus(event, "published")}><Check size={14} /> Approve & publish</button>}{admin && event.status === "published" && <button className="cancel-event-button" disabled={busyId === event._id} onClick={() => changeStatus(event, "cancelled")}><X size={14} /> Cancel event</button>}</div></div>
        </div>
      </article>)}</div>}
    </main>
    {editing && <div className="event-editor-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}><form className="event-editor" onSubmit={saveEvent}>
      <div className="event-editor-head"><div><div className="eyebrow">{editing === "new" ? "NEW LISTING" : "EDIT LISTING"}</div><h2>{editing === "new" ? "Create an event" : "Update event details"}</h2></div><button type="button" className="editor-close" aria-label="Close" onClick={() => setEditing(null)}><X size={20} /></button></div>
      <div className="editor-fields"><label>Event title<input required minLength={3} maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label><div className="editor-two-col"><label>Poster subtitle<input value={form.eventType} onChange={(event) => setForm({ ...form, eventType: event.target.value })} /></label><label>Genre<input required value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })} /></label></div><label>Description<textarea required minLength={20} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><div className="editor-two-col"><label>Venue<input required minLength={3} value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} /></label><label>City<input required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></label></div><label>Event date and time<input required type="datetime-local" value={form.eventDate} onChange={(event) => setForm({ ...form, eventDate: event.target.value })} /></label>
        <div className="editor-tier-title"><strong>Ticket tiers and capacity</strong><span>Existing tier names stay fixed to protect issued tickets.</span></div>{form.tiers.map((tier, index) => <div className="editor-tier-row" key={`${index}-${tier.name}`}><label>Category<input required disabled={editing !== "new"} value={tier.name} onChange={(event) => changeTier(index, "name", event.target.value)} /></label><label>Price ₹<input required type="number" min="0" step="1" value={tier.price} onChange={(event) => changeTier(index, "price", event.target.value)} /></label><label>Seats<input required type="number" min="1" max="5000" step="1" value={tier.totalSeats} onChange={(event) => changeTier(index, "totalSeats", event.target.value)} /></label></div>)}
      </div>
      {error && <div className="management-error">{error}</div>}<div className="event-editor-footer"><span>{editing === "new" && !admin ? "New events go to admin review before appearing publicly." : "Changes save to the connected MongoDB database."}</span><button className="button" disabled={saving}><Save size={15} /> {saving ? "Saving…" : "Save event"}</button></div>
    </form></div>}
  </>;
}
