import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { createIncident, getIncident, getIncidentStats, listIncidents, postIncidentUpdate } from './api.js';

const STATUSES = ['open', 'investigating', 'resolved', 'closed'];
const SEVERITIES = ['SEV1', 'SEV2', 'SEV3'];
const dateTime = (value) => value ? new Date(value).toLocaleString() : '—';

function Shell({ children }) {
  return <div className="app-shell"><header className="topbar"><Link className="brand" to="/">Incident Desk<span>OPERATIONS</span></Link><nav><NavLink to="/" end>Incidents</NavLink><NavLink to="/incidents/new">Report incident</NavLink></nav></header>{children}<footer>Incident Desk <span>Track, communicate, resolve.</span></footer></div>;
}

function ErrorNotice({ error }) { return error ? <div className="notice error" role="alert"><strong>Request failed</strong><span>{error}</span></div> : null; }
function Loading() { return <div className="state-card"><span className="spinner" />Loading incidents…</div>; }
function StatStrip({ stats }) {
  const cells = [['All incidents', stats.total], ['Open', stats.byStatus.open], ['Investigating', stats.byStatus.investigating], ['Resolved', stats.byStatus.resolved], ['SEV1', stats.bySeverity.SEV1]];
  return <section className="stats-strip" aria-label="Incident statistics">{cells.map(([label, value]) => <div className="stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>;
}
function Severity({ value }) { return <span className={`severity sev-${value?.toLowerCase()}`}>{value}</span>; }
function Status({ value }) { return <span className={`status status-${value}`}>{value}</span>; }
function SearchForm({ value, onSearch }) {
  const [draft, setDraft] = useState(value);
  return <form className="search-field" onSubmit={(event) => { event.preventDefault(); onSearch(draft.trim()); }}><span>Search</span><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Search incidents…" /><button aria-label="Search">⌕</button></form>;
}

function IncidentList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [stats, setStats] = useState(null);
  const [response, setResponse] = useState(null);
  const [statsError, setStatsError] = useState('');
  const page = Number(searchParams.get('page') || 1);
  const status = searchParams.get('status') || '';
  const severity = searchParams.get('severity') || '';
  const service = searchParams.get('service') || '';
  const search = searchParams.get('search') || '';
  const queryKey = new URLSearchParams({ page: String(page), status, severity, service, search }).toString();
  useEffect(() => { getIncidentStats().then(setStats).catch((e) => setStatsError(e.message)); }, []);
  useEffect(() => {
    let active = true;
    listIncidents({ page, limit: 10, status, severity, service, search }).then((data) => { if (active) setResponse({ key: queryKey, data }); }).catch((e) => { if (active) setResponse({ key: queryKey, error: e.message }); });
    return () => { active = false; };
  }, [page, status, severity, service, search, queryKey]);

  const filter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page'); setSearchParams(next);
  };
  const loading = response?.key !== queryKey;
  const result = response?.key === queryKey ? response.data : null;
  const error = response?.key === queryKey ? response.error : '';
  const pagination = result?.pagination;

  return <main className="page">
    <div className="page-heading"><div><p className="eyebrow">OPERATIONS OVERVIEW</p><h1>Incidents</h1><p className="subheading">Monitor active issues and keep every response on track.</p></div><Link className="button primary" to="/incidents/new">＋ Report incident</Link></div>
    {statsError ? <ErrorNotice error={`Could not load statistics: ${statsError}`} /> : stats && <StatStrip stats={stats} />}
    <section className="panel list-panel"><div className="filters"><SearchForm key={search} value={search} onSearch={(value) => filter('search', value)} /><label>Status<select value={status} onChange={(e) => filter('status', e.target.value)}><option value="">All statuses</option>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label><label>Severity<select value={severity} onChange={(e) => filter('severity', e.target.value)}><option value="">All severities</option>{SEVERITIES.map((item) => <option key={item}>{item}</option>)}</select></label><label>Service<input value={service} onChange={(e) => filter('service', e.target.value)} placeholder="Any service" /></label></div>
      <div className="list-caption"><span>INCIDENT REGISTER</span>{pagination && <span>{pagination.total} result{pagination.total === 1 ? '' : 's'}</span>}</div>
      {loading ? <Loading /> : error ? <div className="empty-state"><ErrorNotice error={error} /></div> : !result?.items.length ? <div className="empty-state"><span className="empty-icon">○</span><h2>No incidents found</h2><p>Try adjusting the filters, or report a new incident.</p><Link className="button secondary" to="/incidents/new">Report incident</Link></div> : <>
        <div className="incident-list">{result.items.map((incident) => <Link className="incident-row" key={incident._id} to={`/incidents/${incident._id}`}><div className="row-main"><div className="row-title"><strong>{incident.title}</strong><Severity value={incident.severity} /></div><p>{incident.description}</p><div className="row-meta"><span>{incident.service}</span><span>Reported by {incident.reporter}</span><span>{dateTime(incident.createdAt)}</span></div></div><Status value={incident.status} /><span className="row-arrow">→</span></Link>)}</div>
        <div className="pagination"><span>Page {pagination.page} of {Math.max(1, pagination.pages)}</span><div><button className="button secondary" disabled={page <= 1} onClick={() => filter('page', String(page - 1))}>← Previous</button><button className="button secondary" disabled={page >= pagination.pages} onClick={() => filter('page', String(page + 1))}>Next →</button></div></div>
      </>}
    </section>
  </main>;
}

function IncidentForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', severity: 'SEV3', service: '', reporter: '' });
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) { e.preventDefault(); setSaving(true); setError(''); try { const incident = await createIncident(form); navigate(`/incidents/${incident._id}`); } catch (err) { setError(err.message); } finally { setSaving(false); } }
  return <main className="page narrow"><Link to="/" className="back-link">← All incidents</Link><div className="page-heading compact"><div><p className="eyebrow">NEW REPORT</p><h1>Report an incident</h1><p className="subheading">Share what happened so the right people can respond.</p></div></div><form className="panel form-panel" onSubmit={submit}><ErrorNotice error={error} /><label>Title<input required maxLength="200" name="title" value={form.title} onChange={change} placeholder="Short summary of the issue" /></label><label>Description<textarea required maxLength="10000" rows="5" name="description" value={form.description} onChange={change} placeholder="What is happening? Include useful context." /></label><div className="form-grid"><label>Severity<select name="severity" value={form.severity} onChange={change}>{SEVERITIES.map((item) => <option key={item}>{item}</option>)}</select></label><label>Service<input required maxLength="200" name="service" value={form.service} onChange={change} placeholder="e.g. Payments API" /></label></div><label>Reporter<input required maxLength="200" name="reporter" value={form.reporter} onChange={change} placeholder="Your name" /></label><p className="form-hint">New incidents are created with open status.</p><div className="form-actions"><Link className="button secondary" to="/">Cancel</Link><button className="button primary" disabled={saving}>{saving ? 'Submitting…' : 'Create incident'}</button></div></form></main>;
}

function IncidentDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [message, setMessage] = useState(''); const [author, setAuthor] = useState(''); const [nextStatus, setNextStatus] = useState(''); const [saving, setSaving] = useState(false);
  useEffect(() => { let active = true; getIncident(id).then((data) => { if (active) setDetail({ id, data }); }).catch((error) => { if (active) setDetail({ id, error: error.message }); }); return () => { active = false; }; }, [id]);
  const loading = detail?.id !== id;
  const incident = detail?.id === id ? detail.data : null;
  const error = detail?.id === id ? detail.error || '' : '';
  async function submit(e) { e.preventDefault(); setSaving(true); setDetail((current) => ({ ...current, error: '' })); try { const updated = await postIncidentUpdate(id, { message, author, ...(nextStatus ? { status: nextStatus } : {}) }); setDetail({ id, data: updated }); setMessage(''); setNextStatus(''); } catch (e) { setDetail((current) => ({ ...current, error: e.message })); } finally { setSaving(false); } }
  if (loading) return <main className="page"><Loading /></main>;
  if (error && !incident) return <main className="page narrow"><Link to="/" className="back-link">← All incidents</Link><ErrorNotice error={error} /></main>;
  if (!incident) return null;
  const allowed = { open: ['investigating'], investigating: ['resolved'], resolved: ['closed', 'investigating'], closed: [] }[incident.status];
  return <main className="page narrow"><Link to="/" className="back-link">← All incidents</Link>{error && <ErrorNotice error={error} />}<section className="panel detail-card"><div className="detail-top"><div><p className="eyebrow">INCIDENT DETAIL</p><div className="row-title"><h1>{incident.title}</h1><Severity value={incident.severity} /></div></div><Status value={incident.status} /></div><p className="detail-description">{incident.description}</p><div className="detail-facts"><div><span>SERVICE</span><strong>{incident.service}</strong></div><div><span>REPORTED BY</span><strong>{incident.reporter}</strong></div><div><span>CREATED</span><strong>{dateTime(incident.createdAt)}</strong></div><div><span>UPDATED</span><strong>{dateTime(incident.updatedAt)}</strong></div>{incident.resolvedAt && <div><span>RESOLVED</span><strong>{dateTime(incident.resolvedAt)}</strong></div>}</div></section>
    <section className="timeline-section"><div className="section-heading"><div><p className="eyebrow">ACTIVITY</p><h2>Timeline <span>{incident.timeline?.length || 0}</span></h2></div></div><div className="timeline">{incident.timeline?.length ? incident.timeline.map((entry) => <article className="timeline-entry" key={entry._id || `${entry.createdAt}-${entry.message}`}><span className="timeline-dot"/><div className="timeline-content"><div className="timeline-meta"><strong>{entry.author}</strong><time>{dateTime(entry.createdAt)}</time></div><p>{entry.message}</p>{entry.statusChange && <span className="change-label">Status changed to {entry.statusChange}</span>}</div></article>) : <div className="state-card timeline-empty">No timeline notes yet.</div>}</div></section>
    {incident.status !== 'closed' && <form className="panel form-panel note-form" onSubmit={submit}><div><p className="eyebrow">KEEP EVERYONE INFORMED</p><h2>Add a timeline note</h2></div><label>Note<textarea required maxLength="5000" rows="3" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Share an update or handoff…" /></label><div className="form-grid"><label>Your name<input required maxLength="200" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Your name" /></label><label>Change status <span className="optional">optional</span><select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}><option value="">No status change</option>{allowed.map((item) => <option key={item} value={item}>{item}</option>)}</select></label></div><p className="form-hint">Reopening a resolved incident requires a note.</p><div className="form-actions"><button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Add update'}</button></div></form>}
    {incident.status === 'closed' && <div className="notice neutral">This incident is closed. Its timeline is read-only.</div>}
  </main>;
}

export default function App() { return <Shell><Routes><Route path="/" element={<IncidentList />} /><Route path="/incidents/new" element={<IncidentForm />} /><Route path="/incidents/:id" element={<IncidentDetail />} /><Route path="*" element={<main className="page"><div className="empty-state"><h1>Page not found</h1><Link to="/">Return to incidents</Link></div></main>} /></Routes></Shell>; }
