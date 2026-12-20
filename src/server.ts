// A small store for the Playwright suite to drive: HTML pages that load their data from a JSON API.
// Every API answer waits APP_DELAY_MS (default 600 ms), the way a real backend takes time to answer.
import http from 'node:http';

const PORT = Number(process.env.PORT ?? 3100);
const DELAY = Number(process.env.APP_DELAY_MS ?? 600);

export const products = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  name: `Product ${i + 1}`,
  price: 500 + ((i * 137) % 4500),
  tag: ['kitchen', 'garden', 'office', 'travel'][i % 4],
}));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const page = (title: string, body: string, script = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title} · Shard Store</title></head>
<body><nav><a href="/">Home</a> <a href="/search">Search</a> <a href="/cart">Cart (<span id="count">0</span>)</a>
<a href="/login">Sign in</a> <a href="/account">Account</a> <a href="/orders">Orders</a></nav>
<main>${body}</main><footer><a href="/about">About</a> <a href="/help">Help</a></footer>
<script>
const money = (c) => '$' + (c / 100).toFixed(2);
const cart = () => JSON.parse(localStorage.getItem('cart') || '[]');
const save = (c) => { localStorage.setItem('cart', JSON.stringify(c)); count(); };
const count = () => { document.getElementById('count').textContent = cart().length; };
const api = (p, o) => fetch(p, o).then((r) => r.json());
count();
${script}
</script></body></html>`;

const pages: Record<string, (url: URL) => string> = {
  '/': () =>
    page(
      'Home',
      '<h1>Products</h1><select id="sort"><option value="">Featured</option><option value="price">Price</option><option value="name">Name</option></select><ul id="list" aria-busy="true"></ul>',
      `const draw = (s) => api('/api/products?sort=' + s).then((ps) => {
  list.innerHTML = ps.map((p) => '<li><a href="/product/' + p.id + '">' + p.name + '</a> <span class="price">' + money(p.price) + '</span></li>').join('');
  list.setAttribute('aria-busy', 'false');
});
sort.onchange = () => { list.setAttribute('aria-busy', 'true'); draw(sort.value); };
draw('');`,
    ),
  '/product': (url) =>
    page(
      'Product',
      '<h1 id="name">Loading</h1><p id="price"></p><p id="tag"></p><button id="add">Add to cart</button><p id="added" hidden>Added</p>',
      `const id = Number(location.pathname.split('/').pop());
api('/api/products/' + id).then((p) => {
  if (p.error) { document.getElementById('name').textContent = 'Not found'; add.hidden = true; return; }
  document.getElementById('name').textContent = p.name;
  price.textContent = money(p.price);
  tag.textContent = p.tag;
});
add.onclick = () => { save([...cart(), id]); added.hidden = false; };
void ${JSON.stringify(url.pathname)};`,
    ),
  '/search': () =>
    page(
      'Search',
      '<h1>Search</h1><form id="f"><input id="q" name="q" aria-label="Search"><button>Search</button></form><p id="summary"></p><ul id="results"></ul>',
      `f.onsubmit = (e) => { e.preventDefault(); summary.textContent = 'Searching';
  api('/api/search?q=' + encodeURIComponent(q.value)).then((ps) => {
    results.innerHTML = ps.map((p) => '<li>' + p.name + '</li>').join('');
    summary.textContent = ps.length + ' results';
  }); };`,
    ),
  '/cart': () =>
    page(
      'Cart',
      '<h1>Cart</h1><ul id="lines"></ul><p>Total: <span id="total"></span></p><input id="code" aria-label="Discount code"><button id="apply">Apply</button><button id="clear">Empty cart</button><a href="/checkout" id="go">Checkout</a>',
      `const draw = () => api('/api/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: cart(), code: code.value }) }).then((qt) => {
  lines.innerHTML = qt.lines.map((l) => '<li>' + l.name + ' ' + money(l.price) + '</li>').join('');
  total.textContent = money(qt.total);
});
apply.onclick = draw; clear.onclick = () => { save([]); draw(); }; draw();`,
    ),
  '/checkout': () =>
    page(
      'Checkout',
      '<h1>Checkout</h1><form id="f"><input id="email" type="email" aria-label="Email" required><input id="card" aria-label="Card number" required><button>Pay</button></form><p id="result" role="status"></p>',
      `f.onsubmit = (e) => { e.preventDefault(); result.textContent = 'Paying';
  api('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: cart(), email: email.value, card: card.value }) }).then((o) => {
    result.textContent = o.error ? o.error : 'Order ' + o.id + ' placed';
    if (!o.error) save([]);
  }); };`,
    ),
  '/login': () =>
    page(
      'Sign in',
      '<h1>Sign in</h1><form id="f"><input id="user" aria-label="Email"><input id="pass" type="password" aria-label="Password"><button>Sign in</button></form><p id="msg" role="alert"></p>',
      `f.onsubmit = (e) => { e.preventDefault();
  api('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ user: user.value, pass: pass.value }) }).then((r) => {
    if (r.ok) { localStorage.setItem('user', user.value); location.href = '/account'; } else msg.textContent = r.error;
  }); };`,
    ),
  '/account': () =>
    page(
      'Account',
      '<h1>Account</h1><p id="who"></p><button id="out">Sign out</button>',
      `const u = localStorage.getItem('user');
if (!u) location.href = '/login';
else api('/api/me?user=' + encodeURIComponent(u)).then((m) => { who.textContent = 'Signed in as ' + m.user; });
out.onclick = () => { localStorage.removeItem('user'); location.href = '/'; };`,
    ),
  '/orders': () =>
    page(
      'Orders',
      '<h1>Orders</h1><ul id="list"></ul><p id="empty" hidden>No orders yet</p>',
      `api('/api/orders').then((os) => {
  list.innerHTML = os.map((o) => '<li>Order ' + o.id + ': ' + o.items + ' items, ' + money(o.total) + '</li>').join('');
  empty.hidden = os.length > 0;
});`,
    ),
  '/about': () =>
    page('About', '<h1>About</h1><p>A test store for the playwright-shards example.</p>'),
  '/help': () => page('Help', '<h1>Help</h1><p>Use the code SAVE10 for 10% off.</p>'),
};

const orders: { id: number; items: number; total: number }[] = [];
const byId = (id: number) => products.find((p) => p.id === id);

function quote(ids: number[], code: string) {
  const lines = ids.map(byId).filter((p) => p !== undefined);
  const sum = lines.reduce((s, p) => s + p.price, 0);
  return { lines, total: code === 'SAVE10' ? Math.round(sum * 0.9) : sum };
}

async function apiRoute(url: URL, body: Record<string, unknown>) {
  await sleep(DELAY);
  const p = url.pathname;
  if (p === '/api/products') {
    const sort = url.searchParams.get('sort');
    const list = [...products];
    if (sort === 'price') list.sort((a, b) => a.price - b.price);
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
    return list;
  }
  if (p.startsWith('/api/products/'))
    return byId(Number(p.split('/').pop())) ?? { error: 'not found' };
  if (p === '/api/search') {
    const q = (url.searchParams.get('q') ?? '').toLowerCase();
    return products.filter((x) => q && (x.name.toLowerCase().includes(q) || x.tag === q));
  }
  if (p === '/api/quote') return quote((body.ids as number[]) ?? [], String(body.code ?? ''));
  if (p === '/api/login')
    return body.user === 'ada@example.com' && body.pass === 'correct horse'
      ? { ok: true }
      : { ok: false, error: 'Wrong email or password' };
  if (p === '/api/me') return { user: url.searchParams.get('user') };
  if (p === '/api/orders' && body.ids) {
    const ids = body.ids as number[];
    if (!ids.length) return { error: 'Your cart is empty' };
    if (!/^4\d{15}$/.test(String(body.card))) return { error: 'Card declined' };
    const order = { id: orders.length + 1, items: ids.length, total: quote(ids, '').total };
    orders.push(order);
    return order;
  }
  if (p === '/api/orders') return orders;
  return { error: 'not found' };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname === '/health') return void res.end('ok');
  if (url.pathname.startsWith('/api/')) {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const out = await apiRoute(url, raw ? JSON.parse(raw) : {});
    res.setHeader('content-type', 'application/json');
    return void res.end(JSON.stringify(out));
  }
  const key = url.pathname.startsWith('/product/') ? '/product' : url.pathname;
  const render = Object.hasOwn(pages, key) ? pages[key] : undefined;
  res.statusCode = render ? 200 : 404;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(render ? render(url) : page('Not found', '<h1>Not found</h1>'));
});

if (import.meta.main) server.listen(PORT, () => console.log(`store on http://localhost:${PORT}`));

export { money };
