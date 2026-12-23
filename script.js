
'use strict';

/* =========================================================
   ARTF – ADVANCED QA PLAYGROUND
   Major application enhancement – Version 2
   ========================================================= */

const ACCOUNT = Object.freeze({
  email: 'admin@artf.test',
  password: 'Artf@1234'
});

const $ = selector => document.querySelector(selector);
const app = $('#app');
const dlg = $('#dlg');

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[char]);

const btn = (id, text, extra = '') =>
  `<button type="button" id="${id}" ${extra}>${text}</button>`;

const input = (id, label, type = 'text', value = '') =>
  `<label>${label}<input id="${id}" type="${type}" value="${esc(value)}"></label>`;

const select = (id, label, options, value = '') =>
  `<label>${label}<select id="${id}">${options.map(option =>
    `<option value="${esc(option)}" ${option === value ? 'selected' : ''}>${esc(option)}</option>`
  ).join('')}</select></label>`;

const on = (id, callback, event = 'click') => {
  const element = document.getElementById(id);
  if (element) element.addEventListener(event, callback);
};

let toastTimer;

function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    $('#toast').textContent = '';
  }, 3500);
}

const today = () => new Date().toISOString().slice(0, 10);

const dateFor = index =>
  `2026-${String(index % 12 + 1).padStart(2, '0')}-${String(index % 27 + 1).padStart(2, '0')}`;

const makeRange = (count, callback) =>
  Array.from({ length: count }, (_, index) => callback(index));

/* =========================================================
   APPLICATION DATA
   ========================================================= */

function seed() {
  return {
    users: makeRange(22, i => ({
      id: i + 1,
      name: `User ${String(i + 1).padStart(2, '0')}`,
      email: `user${i + 1}@artf.test`,
      role: ['Admin', 'Tester', 'Viewer'][i % 3],
      status: i % 4 ? 'Active' : 'Inactive',
      date: dateFor(i)
    })),

    products: makeRange(32, i => ({
      id: i + 1,
      name: `Product ${String(i + 1).padStart(2, '0')}`,
      category: ['Hardware', 'Software', 'Office', 'Network'][i % 4],
      price: 100 + i * 37,
      stock: i % 9 * 3,
      threshold: 5,
      status: 'Active',
      date: dateFor(i)
    })),

    orders: makeRange(27, i => ({
      id: i + 1,
      name: `Customer ${i + 1}`,
      price: 200 + i * 55,
      qty: 1 + i % 5,
      discount: i % 3 * 5,
      status: ['Pending', 'Shipped', 'Delivered', 'Cancelled'][i % 4],
      date: dateFor(i)
    })),

    activity: [],
    results: {},
    draft: {},
    theme: 'light'
  };
}

let db;

try {
  db = JSON.parse(localStorage.getItem('artf'));
} catch {
  db = null;
}

if (!db || !Array.isArray(db.users) ||
    !Array.isArray(db.products) || !Array.isArray(db.orders)) {
  db = seed();
}

db.activity ||= [];
db.results ||= {};
db.draft ||= {};

function save() {
  try {
    localStorage.setItem('artf', JSON.stringify(db));
    return true;
  } catch {
    toast('Error: could not save application data');
    return false;
  }
}

function logActivity(action, details) {
  db.activity.unshift({
    id: Date.now(),
    action,
    details,
    date: new Date().toLocaleString()
  });

  db.activity = db.activity.slice(0, 200);
  save();
}

function confirmAction(message, callback) {
  dlg.innerHTML = `
    <h3>Confirm action</h3>
    <p>${esc(message)}</p>
    <div class="row">
      ${btn('confirm-yes', 'Confirm')}
      ${btn('confirm-no', 'Cancel')}
    </div>
  `;

  dlg.showModal();

  on('confirm-yes', () => {
    dlg.close();
    callback();
  });

  on('confirm-no', () => dlg.close());
}

function nextId(records) {
  return Math.max(0, ...records.map(record => record.id)) + 1;
}

function orderTotal(order) {
  return Number(
    (order.price * order.qty * (1 - order.discount / 100) * 1.18).toFixed(2)
  );
}

/* =========================================================
   NAVIGATION
   ========================================================= */

const pages = {
  dashboard,
  users: () => table('users'),
  products: () => table('products'),
  orders: () => table('orders'),
  inventory: inventory,
  reports: reports,
  activity: activityLog,
  forms: multiStepForm,
  components,
  lab: challengeLab
};

const pageNames = {
  dashboard: 'Dashboard',
  users: 'Users',
  products: 'Products',
  orders: 'Orders',
  inventory: 'Inventory Insights',
  reports: 'Reports & Analytics',
  activity: 'Activity Log',
  forms: 'Multi-step form',
  components: 'Components',
  lab: 'QA Challenge Lab'
};

function route() {
  const authenticated =
    localStorage.artfAuth === '1' || sessionStorage.artfAuth === '1';

  const requested = location.hash.slice(1);
  const page = pages[requested] ? requested : 'dashboard';

  dlg.close();
  document.documentElement.dataset.theme = db.theme;

  $('#nav').innerHTML = authenticated
    ? Object.entries(pageNames).map(([key, name]) =>
        `<a href="#${key}" ${key === page ? 'aria-current="page"' : ''}>${name}</a>`
      ).join('')
    : '';

  $('#who').textContent = authenticated ? ACCOUNT.email : '';
  $('#logout-btn').hidden = !authenticated;
  $('#reset-btn').hidden = !authenticated;
  $('#theme-btn').hidden = !authenticated;
  $('#nav').hidden = !authenticated;

  if (authenticated) {
    pages[page]();
  } else {
    login();
  }
}

/* =========================================================
   DASHBOARD AND ANALYTICS
   ========================================================= */

function dashboard() {
  app.innerHTML = `
    <h1>Dashboard</h1>
    <p>Application overview and business performance.</p>

    <section>
      <h2>Reporting period</h2>
      <div class="row">
        ${input('dash-from', 'From date', 'date')}
        ${input('dash-to', 'To date', 'date')}
        ${btn('dash-refresh', 'Refresh dashboard')}
      </div>
      <p id="dash-error" class="err"></p>
    </section>

    <div id="dash-stats" class="row"></div>

    <section>
      <h2>Order status summary</h2>
      <div id="dash-orders"></div>
    </section>

    <section>
      <h2>Inventory overview</h2>
      <div id="dash-inventory"></div>
    </section>

    <section>
      <h2>Recent activity</h2>
      <div id="dash-activity"></div>
    </section>
  `;

  const draw = () => {
    const from = $('#dash-from').value;
    const to = $('#dash-to').value;

    if (from && to && from > to) {
      $('#dash-error').textContent = 'From date must be before To date';
      return;
    }

    $('#dash-error').textContent = '';

    const filteredOrders = db.orders.filter(order =>
      (!from || order.date >= from) &&
      (!to || order.date <= to)
    );

    const revenue = filteredOrders
      .filter(order => order.status !== 'Cancelled')
      .reduce((sum, order) => sum + orderTotal(order), 0);

    const pending = filteredOrders.filter(o => o.status === 'Pending').length;
    const shipped = filteredOrders.filter(o => o.status === 'Shipped').length;
    const delivered = filteredOrders.filter(o => o.status === 'Delivered').length;
    const cancelled = filteredOrders.filter(o => o.status === 'Cancelled').length;

    const lowStock = db.products.filter(p => p.stock > 0 && p.stock <= p.threshold).length;
    const outOfStock = db.products.filter(p => p.stock === 0).length;

    const stats = [
      ['Total users', db.users.length],
      ['Active users', db.users.filter(u => u.status === 'Active').length],
      ['Total products', db.products.length],
      ['Total orders', filteredOrders.length],
      ['Revenue including tax', revenue.toFixed(2)],
      ['Low-stock products', lowStock],
      ['Out-of-stock products', outOfStock]
    ];

    $('#dash-stats').innerHTML = stats.map(([name, value]) => `
      <section style="min-width:145px;flex:1">
        <strong>${esc(name)}</strong>
        <h2>${esc(value)}</h2>
      </section>
    `).join('');

    $('#dash-orders').innerHTML = `
      <p>Pending: <strong>${pending}</strong></p>
      <p>Shipped: <strong>${shipped}</strong></p>
      <p>Delivered: <strong>${delivered}</strong></p>
      <p>Cancelled: <strong>${cancelled}</strong></p>
    `;

    $('#dash-inventory').innerHTML = `
      <p>Low-stock products: ${lowStock}</p>
      <p>Out-of-stock products: ${outOfStock}</p>
      <p>Total available units: ${db.products.reduce((sum, p) => sum + p.stock, 0)}</p>
      ${btn('dash-inventory-link', 'Open inventory insights')}
    `;

    $('#dash-activity').innerHTML = db.activity.slice(0, 5).map(item =>
      `<p><strong>${esc(item.action)}</strong> — ${esc(item.details)} <small>${esc(item.date)}</small></p>`
    ).join('') || '<p>No recent activity.</p>';

    on('dash-inventory-link', () => location.hash = '#inventory');
  };

  on('dash-refresh', () => {
    draw();
    toast('Dashboard refreshed');
  });

  on('dash-from', draw, 'change');
  on('dash-to', draw, 'change');

  draw();
}

/* =========================================================
   GENERIC DATA TABLES
   ========================================================= */

const config = {
  users: {
    fields: [
      ['name', 'text'],
      ['email', 'email'],
      ['role', ['Admin', 'Tester', 'Viewer']],
      ['status', ['Active', 'Inactive']],
      ['date', 'date']
    ],
    filter: 'status'
  },

  products: {
    fields: [
      ['name', 'text'],
      ['category', ['Hardware', 'Software', 'Office', 'Network']],
      ['price', 'number'],
      ['stock', 'number'],
      ['threshold', 'number'],
      ['status', ['Active', 'Inactive']],
      ['date', 'date']
    ],
    filter: 'category'
  },

  orders: {
    fields: [
      ['name', 'text'],
      ['price', 'number'],
      ['qty', 'number'],
      ['discount', 'number'],
      ['status', ['Pending', 'Shipped', 'Delivered', 'Cancelled']],
      ['date', 'date']
    ],
    filter: 'status'
  }
};

function table(kind) {
  const cfg = config[kind];

  const state = {
    query: '',
    filter: 'All',
    sort: 'id',
    direction: 1,
    page: 0,
    selected: new Set()
  };

  const records = () => db[kind]
    .filter(record =>
      Object.values(record).join(' ').toLowerCase().includes(state.query) &&
      (state.filter === 'All' || record[cfg.filter] === state.filter)
    )
    .sort((a, b) => {
      const left = a[state.sort];
      const right = b[state.sort];

      return (left > right ? 1 : left < right ? -1 : 0) * state.direction;
    });

  app.innerHTML = `
    <h1>${pageNames[kind]}</h1>

    <div class="row">
      ${input(`${kind}-search`, 'Search', 'search')}
      ${select(`${kind}-filter`, `Filter by ${cfg.filter}`,
        ['All', ...new Set(cfg.fields.find(f => f[0] === cfg.filter)[1])])}
      ${btn(`${kind}-create`, `Create ${kind.slice(0, -1)}`)}
      ${btn(`${kind}-bulk`, 'Delete selected')}
      ${btn(`${kind}-export`, 'Export CSV')}
    </div>

    ${kind === 'users' ? `
      <div class="row">
        ${btn('users-select-page', 'Select current page')}
        ${btn('users-clear-selection', 'Clear selection')}
        ${btn('users-activate', 'Activate selected')}
        ${btn('users-deactivate', 'Deactivate selected')}
      </div>
    ` : ''}

    <div id="table-list" class="scroll"></div>
  `;

  function draw() {
    const all = records();
    const totalPages = Math.max(1, Math.ceil(all.length / 8));

    state.page = Math.min(Math.max(0, state.page), totalPages - 1);

    const columns = ['id', ...cfg.fields.map(field => field[0])];

    $('#table-list').innerHTML = `
      <p>${all.length} records, ${state.selected.size} selected</p>

      <table>
        <thead>
          <tr>
            <th>Select</th>
            ${columns.map(column => `
              <th>${btn(`${kind}-sort-${column}`, `Sort ${column}`)}</th>
            `).join('')}
            ${kind === 'orders' ? '<th>Total including tax</th>' : ''}
            ${kind === 'products' ? '<th>Stock status</th>' : ''}
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          ${all.slice(state.page * 8, state.page * 8 + 8).map(record => {
            const key = `${kind}-${record.id}`;

            let stockStatus = '';
            if (kind === 'products') {
              stockStatus = record.stock === 0
                ? 'Out of stock'
                : record.stock <= record.threshold
                  ? 'Low stock'
                  : 'Available';
            }

            return `
              <tr>
                <td>
                  <input type="checkbox" id="select-${key}"
                    ${state.selected.has(record.id) ? 'checked' : ''}>
                </td>

                ${columns.map(column => `
                  <td>${esc(record[column])}</td>
                `).join('')}

                ${kind === 'orders' ? `<td>${orderTotal(record).toFixed(2)}</td>` : ''}
                ${kind === 'products' ? `<td>${stockStatus}</td>` : ''}

                <td>
                  ${btn(`view-${key}`, 'View')}
                  ${btn(`edit-${key}`, 'Edit')}
                  ${btn(`delete-${key}`, 'Delete')}
                  ${kind === 'products' ? `
                    ${btn(`stock-add-${record.id}`, 'Add stock')}
                    ${btn(`stock-remove-${record.id}`, 'Remove stock')}
                  ` : ''}
                  ${kind === 'orders' ? btn(`status-${record.id}`, 'Update status') : ''}
                </td>
              </tr>
            `;
          }).join('') || '<tr><td colspan="12">No records found.</td></tr>'}
        </tbody>
      </table>

      <div class="row">
        ${btn(`${kind}-prev`, 'Previous', state.page === 0 ? 'disabled' : '')}
        <span>Page ${state.page + 1} of ${totalPages}</span>
        ${btn(`${kind}-next`, 'Next', state.page >= totalPages - 1 ? 'disabled' : '')}
      </div>
    `;

    columns.forEach(column => {
      on(`${kind}-sort-${column}`, () => {
        state.direction = state.sort === column ? -state.direction : 1;
        state.sort = column;
        draw();
      });
    });

    on(`${kind}-prev`, () => {
      state.page--;
      draw();
    });

    on(`${kind}-next`, () => {
      state.page++;
      draw();
    });

    all.slice(state.page * 8, state.page * 8 + 8).forEach(record => {
      const key = `${kind}-${record.id}`;

      on(`select-${key}`, event => {
        if (event.target.checked) state.selected.add(record.id);
        else state.selected.delete(record.id);
        draw();
      }, 'change');

      on(`view-${key}`, () => viewRecord(kind, record));
      on(`edit-${key}`, () => editRecord(kind, record, draw));

      on(`delete-${key}`, () => {
        confirmAction(`Delete record ${record.id}?`, () => {
          db[kind] = db[kind].filter(item => item.id !== record.id);
          state.selected.delete(record.id);
          logActivity('Record deleted', `${kind} record ${record.id}`);
          draw();
          toast('Record deleted');
        });
      });

      if (kind === 'products') {
        on(`stock-add-${record.id}`, () => adjustStock(record, 1, draw));
        on(`stock-remove-${record.id}`, () => adjustStock(record, -1, draw));
      }

      if (kind === 'orders') {
        on(`status-${record.id}`, () => updateOrderStatus(record, draw));
      }
    });
  }

  on(`${kind}-search`, event => {
    state.query = event.target.value.toLowerCase();
    state.page = 0;
    draw();
  }, 'input');

  on(`${kind}-filter`, event => {
    state.filter = event.target.value;
    state.page = 0;
    draw();
  }, 'change');

  on(`${kind}-create`, () => editRecord(kind, null, draw));

  on(`${kind}-bulk`, () => {
    if (!state.selected.size) {
      toast('Error: select at least one record');
      return;
    }

    confirmAction(`Delete ${state.selected.size} selected records?`, () => {
      db[kind] = db[kind].filter(record => !state.selected.has(record.id));
      const count = state.selected.size;
      state.selected.clear();
      logActivity('Bulk deletion', `${count} ${kind} records deleted`);
      draw();
      toast(`${count} records deleted`);
    });
  });

  on(`${kind}-export`, () => exportCSV(kind, records()));

  if (kind === 'users') {
    on('users-select-page', () => {
      const visible = records().slice(state.page * 8, state.page * 8 + 8);
      const allSelected = visible.length &&
        visible.every(record => state.selected.has(record.id));

      visible.forEach(record => {
        if (allSelected) state.selected.delete(record.id);
        else state.selected.add(record.id);
      });

      draw();
      toast(allSelected ? 'Current page selection cleared' : 'Current page selected');
    });

    on('users-clear-selection', () => {
      state.selected.clear();
      draw();
      toast('Selection cleared');
    });

    ['activate', 'deactivate'].forEach(action => {
      on(`users-${action}`, () => {
        if (!state.selected.size) {
          toast('Error: select at least one user');
          return;
        }

        let changed = 0;

        db.users.forEach(user => {
          if (state.selected.has(user.id)) {
            const nextStatus = action === 'activate' ? 'Active' : 'Inactive';

            if (user.status !== nextStatus) {
              user.status = nextStatus;
              changed++;
            }
          }
        });

        state.selected.clear();
        logActivity('Bulk user status update', `${changed} users changed`);
        draw();
        toast(`${changed} user(s) updated`);
      });
    });
  }

  draw();
}

/* =========================================================
   RECORD DETAILS AND EDITING
   ========================================================= */

function viewRecord(kind, record) {
  dlg.innerHTML = `
    <h2>${pageNames[kind]} record ${record.id}</h2>
    ${Object.entries(record).map(([key, value]) =>
      `<p><strong>${esc(key)}:</strong> ${esc(value)}</p>`
    ).join('')}
    ${kind === 'orders' ? `<p><strong>Total including tax:</strong> ${orderTotal(record).toFixed(2)}</p>` : ''}
    ${btn('close-record-view', 'Close')}
  `;

  dlg.showModal();
  on('close-record-view', () => dlg.close());
}

function validateRecord(kind, record, original) {
  let error = '';

  for (const field of config[kind].fields) {
    const name = field[0];
    const value = record[name];

    if (value === '' || value === null || value === undefined) {
      error ||= `${name} is required`;
    }
  }

  if (kind === 'users') {
    record.name = String(record.name).trim();
    record.email = String(record.email).trim().toLowerCase();

    if (record.name.length < 2) error ||= 'Name must contain at least 2 characters';
    if (record.name.length > 80) error ||= 'Name cannot exceed 80 characters';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
      error ||= 'Enter a valid email address';
    }

    if (db.users.some(user =>
      user.email.toLowerCase() === record.email &&
      user.id !== original?.id
    )) {
      error ||= 'Email already exists';
    }

    if (!['Admin', 'Tester', 'Viewer'].includes(record.role)) {
      error ||= 'Select a valid role';
    }

    if (!['Active', 'Inactive'].includes(record.status)) {
      error ||= 'Select a valid status';
    }
  }

  if (kind === 'products') {
    if (Number(record.price) < 0) error ||= 'Price cannot be negative';
    if (!Number.isInteger(Number(record.stock)) || Number(record.stock) < 0) {
      error ||= 'Stock must be a non-negative whole number';
    }
    if (!Number.isInteger(Number(record.threshold)) || Number(record.threshold) < 0) {
      error ||= 'Stock threshold must be a non-negative whole number';
    }
  }

  if (kind === 'orders') {
    if (Number(record.price) < 0) error ||= 'Price cannot be negative';
    if (!Number.isInteger(Number(record.qty)) || Number(record.qty) < 1) {
      error ||= 'Quantity must be at least 1';
    }
    if (Number(record.discount) < 0 || Number(record.discount) > 100) {
      error ||= 'Discount must be between 0 and 100';
    }
  }

  return error;
}

function editRecord(kind, original, redraw) {
  const cfg = config[kind];

  dlg.innerHTML = `
    <h2>${original ? 'Edit' : 'Create'} ${kind.slice(0, -1)}</h2>

    <form id="record-form">
      ${cfg.fields.map(([name, type]) => {
        const value = original?.[name] ?? '';

        return Array.isArray(type)
          ? select(`field-${name}`, name, type, value)
          : input(`field-${name}`, name, type, value);
      }).join('')}

      <p id="record-error" class="err"></p>

      <div class="row">
        <button type="submit" id="save-record">Save record</button>
        ${btn('cancel-record', 'Cancel')}
      </div>
    </form>
  `;

  dlg.showModal();
  on('cancel-record', () => dlg.close());

  on('record-form', event => {
    event.preventDefault();

    const record = {
      id: original?.id ?? nextId(db[kind])
    };

    cfg.fields.forEach(([name, type]) => {
      const value = $(`#field-${name}`).value.trim();
      record[name] = type === 'number' ? Number(value) : value;
    });

    const error = validateRecord(kind, record, original);

    if (error) {
      $('#record-error').textContent = error;
      return;
    }

    if (original) {
      Object.assign(original, record);
      logActivity('Record updated', `${kind} record ${record.id}`);
    } else {
      db[kind].unshift(record);
      logActivity('Record created', `${kind} record ${record.id}`);
    }

    save();
    dlg.close();
    redraw();
    toast('Record saved successfully');
  }, 'submit');
}

/* =========================================================
   PRODUCT INVENTORY
   ========================================================= */

function adjustStock(product, direction, redraw) {
  dlg.innerHTML = `
    <h2>${direction > 0 ? 'Add stock' : 'Remove stock'}</h2>
    <p>Product: ${esc(product.name)}</p>
    <p>Current stock: ${product.stock}</p>
    ${input('stock-quantity', 'Quantity', 'number', '1')}
    <p id="stock-error" class="err"></p>
    <div class="row">
      ${btn('confirm-stock-change', 'Confirm')}
      ${btn('cancel-stock-change', 'Cancel')}
    </div>
  `;

  dlg.showModal();

  on('cancel-stock-change', () => dlg.close());

  on('confirm-stock-change', () => {
    const quantity = Number($('#stock-quantity').value);

    if (!Number.isInteger(quantity) || quantity < 1) {
      $('#stock-error').textContent = 'Enter a positive whole number';
      return;
    }

    if (direction < 0 && quantity > product.stock) {
      $('#stock-error').textContent = 'Cannot remove more stock than available';
      return;
    }

    product.stock += direction * quantity;

    logActivity(
      direction > 0 ? 'Stock increased' : 'Stock decreased',
      `${product.name}: ${direction * quantity} units`
    );

    save();
    dlg.close();
    redraw();
    toast('Inventory updated');
  });
}

function inventory() {
  const low = db.products.filter(p => p.stock > 0 && p.stock <= p.threshold);
  const empty = db.products.filter(p => p.stock === 0);
  const available = db.products.filter(p => p.stock > p.threshold);

  app.innerHTML = `
    <h1>Inventory Insights</h1>
    <p>Monitor product availability and stock levels.</p>

    <div class="row">
      <section><h3>Total products</h3><h2>${db.products.length}</h2></section>
      <section><h3>Available</h3><h2>${available.length}</h2></section>
      <section><h3>Low stock</h3><h2>${low.length}</h2></section>
      <section><h3>Out of stock</h3><h2>${empty.length}</h2></section>
    </div>

    <section>
      <h2>Low-stock products</h2>
      <div id="low-stock-list"></div>
    </section>

    <section>
      <h2>Out-of-stock products</h2>
      <div id="empty-stock-list"></div>
    </section>

    <section>
      <h2>Stock by category</h2>
      <div id="category-stock"></div>
    </section>

    ${btn('inventory-products', 'Open Products')}
  `;

  $('#low-stock-list').innerHTML = low.map(p =>
    `<p>${esc(p.name)} — ${p.stock} units (threshold: ${p.threshold})</p>`
  ).join('') || '<p>No low-stock products.</p>';

  $('#empty-stock-list').innerHTML = empty.map(p =>
    `<p>${esc(p.name)} — Out of stock</p>`
  ).join('') || '<p>No out-of-stock products.</p>';

  const categories = [...new Set(db.products.map(p => p.category))];

  $('#category-stock').innerHTML = categories.map(category => {
    const products = db.products.filter(p => p.category === category);
    const units = products.reduce((sum, p) => sum + p.stock, 0);

    return `<p><strong>${esc(category)}</strong>: ${products.length} products, ${units} units</p>`;
  }).join('');

  on('inventory-products', () => location.hash = '#products');
}

/* =========================================================
   ORDER STATUS MANAGEMENT
   ========================================================= */

function updateOrderStatus(order, redraw) {
  const statuses = ['Pending', 'Shipped', 'Delivered', 'Cancelled'];

  dlg.innerHTML = `
    <h2>Update order status</h2>
    <p>Order: ${order.id}</p>
    <p>Current status: ${esc(order.status)}</p>
    ${select('new-order-status', 'New status', statuses, order.status)}
    <p id="order-status-error" class="err"></p>
    <div class="row">
      ${btn('save-order-status', 'Save status')}
      ${btn('cancel-order-status', 'Cancel')}
    </div>
  `;

  dlg.showModal();

  on('cancel-order-status', () => dlg.close());

  on('save-order-status', () => {
    const nextStatus = $('#new-order-status').value;

    if (!statuses.includes(nextStatus)) {
      $('#order-status-error').textContent = 'Select a valid order status';
      return;
    }

    if (order.status === 'Cancelled' && nextStatus !== 'Cancelled') {
      $('#order-status-error').textContent =
        'Cancelled orders cannot be reopened through this action';
      return;
    }

    const previous = order.status;
    order.status = nextStatus;

    logActivity('Order status updated', `Order ${order.id}: ${previous} to ${nextStatus}`);

    save();
    dlg.close();
    redraw();
    toast('Order status updated');
  });
}

/* =========================================================
   REPORTS
   ========================================================= */

function reports() {
  const totalRevenue = db.orders
    .filter(order => order.status !== 'Cancelled')
    .reduce((sum, order) => sum + orderTotal(order), 0);

  const averageOrder = db.orders.length
    ? totalRevenue / db.orders.length
    : 0;

  const totalStock = db.products.reduce((sum, p) => sum + p.stock, 0);

  app.innerHTML = `
    <h1>Reports & Analytics</h1>
    <p>Summary of application performance and operational data.</p>

    <section>
      <h2>Financial summary</h2>
      <p>Total revenue: <strong>${totalRevenue.toFixed(2)}</strong></p>
      <p>Average order value: <strong>${averageOrder.toFixed(2)}</strong></p>
      <p>Total orders: <strong>${db.orders.length}</strong></p>
    </section>

    <section>
      <h2>Order performance</h2>
      ${['Pending', 'Shipped', 'Delivered', 'Cancelled'].map(status =>
        `<p>${status}: ${db.orders.filter(o => o.status === status).length}</p>`
      ).join('')}
    </section>

    <section>
      <h2>Inventory performance</h2>
      <p>Total stock units: ${totalStock}</p>
      <p>Low-stock products: ${db.products.filter(p => p.stock > 0 && p.stock <= p.threshold).length}</p>
      <p>Out-of-stock products: ${db.products.filter(p => p.stock === 0).length}</p>
    </section>

    <section>
      <h2>User performance</h2>
      <p>Active users: ${db.users.filter(u => u.status === 'Active').length}</p>
      <p>Inactive users: ${db.users.filter(u => u.status === 'Inactive').length}</p>
    </section>

    ${btn('report-export-orders', 'Export orders')}
    ${btn('report-export-products', 'Export products')}
    ${btn('report-export-users', 'Export users')}
  `;

  on('report-export-orders', () => exportCSV('orders', db.orders));
  on('report-export-products', () => exportCSV('products', db.products));
  on('report-export-users', () => exportCSV('users', db.users));
}

/* =========================================================
   ACTIVITY LOG
   ========================================================= */

function activityLog() {
  app.innerHTML = `
    <h1>Activity Log</h1>
    <p>Track changes made within the ARTF application.</p>

    <div class="row">
      ${input('activity-search', 'Search activity', 'search')}
      ${btn('activity-refresh', 'Refresh')}
      ${btn('activity-clear', 'Clear activity')}
    </div>

    <div id="activity-list"></div>
  `;

  const draw = () => {
    const query = $('#activity-search').value.toLowerCase();

    const items = db.activity.filter(item =>
      `${item.action} ${item.details} ${item.date}`.toLowerCase().includes(query)
    );

    $('#activity-list').innerHTML = items.map(item => `
      <section>
        <strong>${esc(item.action)}</strong>
        <p>${esc(item.details)}</p>
        <small>${esc(item.date)}</small>
      </section>
    `).join('') || '<p>No activity records found.</p>';
  };

  on('activity-search', draw, 'input');
  on('activity-refresh', draw);

  on('activity-clear', () => {
    confirmAction('Clear the entire activity log?', () => {
      db.activity = [];
      save();
      draw();
      toast('Activity log cleared');
    });
  });

  draw();
}

/* =========================================================
   CSV EXPORT
   ========================================================= */

function exportCSV(name, records) {
  if (!records.length) {
    toast('No records available to export');
    return;
  }

  const headers = Object.keys(records[0]);

  const escapeCSV = value => {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
  };

  const content = [
    headers.map(escapeCSV).join(','),
    ...records.map(record =>
      headers.map(header => escapeCSV(record[header])).join(',')
    )
  ].join('\r\n');

  const blob = new Blob([content], {
    type: 'text/csv;charset=utf-8'
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `${name}.csv`;
  link.click();

  URL.revokeObjectURL(url);

  logActivity('CSV exported', `${name} report exported`);
  toast('CSV export started');
}

/* =========================================================
   MULTI-STEP FORM
   ========================================================= */

function multiStepForm() {
  let step = 1;
  const data = db.draft;

  const draw = () => {
    app.innerHTML = `
      <h1>Multi-step form</h1>
      <p>Step ${step} of 3</p>

      ${step === 1 ? `
        ${input('full-name', 'Full name', 'text', data.fullname)}
        ${input('phone', 'Phone (10 digits)', 'tel', data.phone)}
      ` : step === 2 ? `
        ${select('user-role', 'Role', ['Choose', 'Viewer', 'Admin'], data.userrole || 'Choose')}
        ${input('admin-code', 'Admin code (4 digits)', 'text', data.admincode)}
      ` : `
        <p>Name: ${esc(data.fullname)}</p>
        <p>Phone: ${esc(data.phone)}</p>
        <p>Role: ${esc(data.userrole)}</p>
        <label><input type="checkbox" id="terms"> I accept the terms</label>
      `}

      <p id="multi-error" class="err"></p>

      <div class="row">
        ${btn('multi-back', 'Back', step === 1 ? 'disabled' : '')}
        ${step < 3 ? btn('multi-next', 'Next step') : btn('multi-submit', 'Submit')}
        ${btn('multi-draft', 'Save draft')}
        ${btn('multi-reset', 'Reset form')}
      </div>
    `;

    app.querySelectorAll('input,select').forEach(element => {
      element.addEventListener('input', () => {
        const key = element.id.replaceAll('-', '');
        data[key] = element.type === 'checkbox' ? element.checked : element.value;
      });
    });

    on('multi-back', () => {
      step--;
      draw();
    });

    on('multi-next', () => {
      let error = '';

      if (step === 1) {
        if (!(data.fullname || '').trim()) error = 'Full name is required';
        else if (!/^\d{10}$/.test(data.phone || '')) error = 'Phone must be 10 digits';
      } else {
        if (!data.userrole || data.userrole === 'Choose') {
          error = 'Select a role';
        } else if (data.userrole === 'Admin' && !/^\d{4}$/.test(data.admincode || '')) {
          error = 'Admin code must be 4 digits';
        }
      }

      if (error) {
        $('#multi-error').textContent = error;
        return;
      }

      step++;
      draw();
    });

    on('multi-draft', () => {
      save();
      logActivity('Form draft saved', 'Multi-step form draft saved');
      toast('Draft saved');
    });

    on('multi-reset', () => {
      db.draft = {};
      save();
      multiStepForm();
    });

    on('multi-submit', () => {
      if (!$('#terms').checked) {
        $('#multi-error').textContent = 'Accept the terms before submitting';
        return;
      }

      db.draft = {};
      save();
      logActivity('Application submitted', 'Multi-step form submitted');
      toast('Application submitted successfully');
      multiStepForm();
    });
  };

  draw();
}

/* =========================================================
   COMPONENTS
   ========================================================= */

function components() {
  app.innerHTML = `
    <h1>Components</h1>

    <section>
      <h2>Failed request and retry</h2>
      ${btn('component-load', 'Load report')}
      <p id="component-result"></p>
    </section>

    <section>
      <h2>Delayed autocomplete</h2>
      ${input('component-search', 'Find product', 'search')}
      <div id="component-suggestions"></div>
    </section>

    <section>
      <h2>Drag to reorder</h2>
      <ul id="component-sort">
        ${['Plan', 'Build', 'Test', 'Release'].map(item =>
          `<li draggable="true">${item}</li>`
        ).join('')}
      </ul>
    </section>

    <section>
      <h2>Nested modal</h2>
      ${btn('component-modal', 'Open modal')}
    </section>

    <section>
      <h2>Stopwatch</h2>
      ${btn('component-watch', 'Start stopwatch')}
      <span id="component-time">0</span> seconds
    </section>
  `;

  let attempts = 0;
  let autocompleteTimer;
  let stopwatch;
  let seconds = 0;
  let dragged;

  on('component-load', () => {
    $('#component-result').textContent = 'Loading...';

    setTimeout(() => {
      attempts++;

      $('#component-result').textContent = attempts < 3
        ? `Request failed. Attempt ${attempts}. Retry.`
        : `Report loaded successfully on attempt ${attempts}.`;
    }, 800);
  });

  on('component-search', event => {
    clearTimeout(autocompleteTimer);

    const query = event.target.value.toLowerCase();

    autocompleteTimer = setTimeout(() => {
      const matches = db.products.filter(product =>
        product.name.toLowerCase().includes(query)
      ).slice(0, 5);

      $('#component-suggestions').innerHTML = matches.map(product =>
        `<p>${esc(product.name)}</p>`
      ).join('') || (query ? '<p>No matching products</p>' : '');
    }, 500);
  }, 'input');

  app.querySelectorAll('#component-sort li').forEach(item => {
    item.addEventListener('dragstart', () => {
      dragged = item;
    });

    item.addEventListener('dragover', event => event.preventDefault());

    item.addEventListener('drop', event => {
      event.preventDefault();
      if (dragged && dragged !== item) item.before(dragged);
    });
  });

  on('component-modal', () => {
    dlg.innerHTML = `
      <h2>Outer modal</h2>
      ${btn('component-inner', 'Open inner modal')}
      ${btn('component-close', 'Close')}
    `;

    dlg.showModal();

    on('component-inner', () => {
      toast('Nested modal interaction requested');
    });

    on('component-close', () => dlg.close());
  });

  on('component-watch', () => {
    if (stopwatch) {
      clearInterval(stopwatch);
      stopwatch = null;
      $('#component-watch').textContent = 'Start stopwatch';
      return;
    }

    stopwatch = setInterval(() => {
      seconds++;
      $('#component-time').textContent = seconds;
    }, 1000);

    $('#component-watch').textContent = 'Stop stopwatch';
  });
}

/* =========================================================
   QA CHALLENGE LAB
   ========================================================= */

const scenarios = [
  ['Beginner', 'Login with valid credentials', 'Login', 'Dashboard is shown'],
  ['Beginner', 'Reject invalid email format', 'Users > Create user, enter abc, save', 'Email error is shown'],
  ['Beginner', 'Log out', 'Press Log out', 'Login form is shown'],
  ['Beginner', 'Switch theme and reload', 'Press Switch theme, reload', 'Theme persists'],
  ['Beginner', 'Search users', 'Users > search User 05', 'Matching user is shown'],
  ['Intermediate', 'Create and delete a user', 'Create, then delete user', 'Record is removed'],
  ['Intermediate', 'Reject duplicate email', 'Create user with existing email', 'Duplicate email error'],
  ['Intermediate', 'Bulk deactivate users', 'Select two users and deactivate', 'Both users become Inactive'],
  ['Intermediate', 'Empty search result', 'Products > search unknown product', 'No records message'],
  ['Intermediate', 'Invalid date range', 'Dashboard: From date after To date', 'Range error'],
  ['Advanced', 'Adjust product stock', 'Products > Add stock', 'Stock increases'],
  ['Advanced', 'Prevent negative inventory', 'Remove more stock than available', 'Validation error appears'],
  ['Advanced', 'Update order status', 'Orders > Update status', 'Status changes'],
  ['Advanced', 'Reject invalid order quantity', 'Create order with quantity zero', 'Validation error appears'],
  ['Advanced', 'Review inventory insights', 'Open Inventory Insights', 'Stock summaries are displayed'],
  ['Advanced', 'Review reports', 'Open Reports & Analytics', 'Summary values are displayed'],
  ['Advanced', 'Review activity history', 'Open Activity Log', 'Recorded actions are displayed'],
  ['Expert', 'Full user lifecycle', 'Create, edit and delete a user', 'Each change is visible'],
  ['Expert', 'Export CSV', 'Export a product report', 'CSV file is generated'],
  ['Expert', 'Dashboard dependency', 'Change an order and refresh dashboard', 'Order summary reflects the change'],
  ['Expert', 'Reset restores data', 'Delete a user and reset application', 'Seed data is restored']
];

function challengeLab() {
  app.innerHTML = `
    <h1>QA Challenge Lab</h1>
    <p>Execute the scenarios and record their results.</p>
    <p>Precondition: signed in to ARTF.</p>

    ${scenarios.map(([level, title, steps, expected], index) => {
      const id = `QA-${String(index + 1).padStart(3, '0')}`;

      return `
        <section>
          <h3>${id}: ${esc(title)}</h3>
          <p>Level: ${level}</p>
          <p>Steps: ${esc(steps)}</p>
          <p><strong>Expected:</strong> ${esc(expected)}</p>

          ${select(`${id}-status`, 'Status',
            ['Not run', 'Passed', 'Failed'], db.results[id] || 'Not run')}

          ${btn(`${id}-reset`, 'Reset status')}
        </section>
      `;
    }).join('')}
  `;

  scenarios.forEach((scenario, index) => {
    const id = `QA-${String(index + 1).padStart(3, '0')}`;

    on(`${id}-status`, event => {
      db.results[id] = event.target.value;
      save();
    }, 'change');

    on(`${id}-reset`, () => {
      delete db.results[id];
      save();
      $(`#${id}-status`).value = 'Not run';
    });
  });
}

/* =========================================================
   LOGIN
   ========================================================= */

function login() {
  app.innerHTML = `
    <section>
      <h1>Log in to ARTF</h1>
      <p>Demo account: ${ACCOUNT.email} / ${ACCOUNT.password}</p>

      <form id="login-form">
        ${input('login-email', 'Email', 'email')}
        ${input('login-password', 'Password', 'password')}

        <label>
          <input type="checkbox" id="remember">
          Remember me
        </label>

        <p id="login-error" class="err"></p>

        <button type="submit">Log in</button>
        ${btn('show-password', 'Show password')}
      </form>
    </section>
  `;

  on('show-password', () => {
    const password = $('#login-password');
    password.type = password.type === 'password' ? 'text' : 'password';
  });

  on('login-form', event => {
    event.preventDefault();

    if (
      $('#login-email').value !== ACCOUNT.email ||
      $('#login-password').value !== ACCOUNT.password
    ) {
      $('#login-error').textContent = 'Invalid email or password';
      return;
    }

    if ($('#remember').checked) {
      localStorage.artfAuth = '1';
      delete sessionStorage.artfAuth;
    } else {
      sessionStorage.artfAuth = '1';
      delete localStorage.artfAuth;
    }

    location.hash = '#dashboard';
    route();
  }, 'submit');
}

/* =========================================================
   GLOBAL EVENTS
   ========================================================= */

on('theme-btn', () => {
  db.theme = db.theme === 'dark' ? 'light' : 'dark';
  save();
  document.documentElement.dataset.theme = db.theme;
});

on('menu-btn', () => {
  document.body.classList.toggle('closed');
});

on('logout-btn', () => {
  delete localStorage.artfAuth;
  delete sessionStorage.artfAuth;
  location.hash = '';
  route();
});

on('reset-btn', () => {
  confirmAction('Reset all demo application data?', () => {
    db = seed();
    save();
    route();
    toast('Demo data restored');
  });
});

window.addEventListener('hashchange', route);

route();
