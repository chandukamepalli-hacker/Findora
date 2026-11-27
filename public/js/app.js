
const $ = s => document.querySelector(s);

const sections = [
    'explore',
    'authSection',
    'reportSection',
    'dashboard',
    'admin'
];

let token = sessionStorage.getItem('token') || '';
let me = null;

// Prevent HTML injection
const safe = s =>
    String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));

// Display selected section
function show(id) {
    sections.forEach(s => {
        $('#' + s).hidden = s !== id;
    });

    $('#notice').textContent = '';
    window.scrollTo(0, 0);
}

// Display notification
function notice(s) {
    $('#notice').textContent = s;
}

// Custom Findora confirmation dialog
function showConfirm(message, confirmText = 'Confirm') {
    return new Promise(resolve => {
        const dialog = document.createElement('dialog');
        dialog.className = 'findora-dialog';

        dialog.innerHTML = `
            <div class="dialog-content">
                <h2>Confirm action</h2>
                <p class="dialog-message"></p>

                <div class="dialog-actions">
                    <button type="button" class="dialog-cancel">
                        Cancel
                    </button>

                    <button type="button" class="dialog-confirm"></button>
                </div>
            </div>
        `;

        dialog.querySelector('.dialog-message').textContent = message;
        dialog.querySelector('.dialog-confirm').textContent = confirmText;

        let finished = false;

        function finish(result) {
            if (finished) return;

            finished = true;
            dialog.close();
            dialog.remove();
            resolve(result);
        }

        dialog.querySelector('.dialog-cancel').onclick =
            () => finish(false);

        dialog.querySelector('.dialog-confirm').onclick =
            () => finish(true);

        dialog.addEventListener('cancel', e => {
            e.preventDefault();
            finish(false);
        });

        document.body.appendChild(dialog);
        dialog.showModal();
    });
}

// API request function
async function api(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };

    if (token) {
        headers.Authorization = 'Bearer ' + token;
    }

    if (opts.body && !(opts.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const r = await fetch('/api' + path, {
        ...opts,
        headers
    });

    const data = await r.json().catch(() => ({}));

    if (!r.ok) {
        throw Error(data.error || 'Request failed');
    }

    return data;
}

// Check login
function requireLogin() {
    if (!token) {
        show('authSection');
        notice('Login first');
        return false;
    }

    return true;
}

// Update navigation
function refreshNav() {
    const loggedIn = Boolean(token);

    // Normalize the role received from the backend
    const role = String(me?.role || '')
        .trim()
        .toLowerCase();

    const isAdmin = loggedIn && role === 'admin';

    $('#authBtn').hidden = loggedIn;
    $('#logoutBtn').hidden = !loggedIn;

    // Admin button visibility
    $('#adminBtn').hidden = !isAdmin;

    // Debug information
    console.log('Findora Navigation:', {
        loggedIn,
        role,
        isAdmin,
        adminButtonExists: Boolean($('#adminBtn')),
        adminButtonHidden: $('#adminBtn')?.hidden
    });
}

// Load logged-in user
async function loadMe() {
    me = null;

    if (!token) {
        refreshNav();
        return;
    }

    try {
        const response = await api('/me');

        // Support both response formats
        me = response.user || response;

        // Debug information
        console.log('Findora /api/me response:', response);
        console.log('Findora logged-in user:', me);
        console.log('Findora user role:', me?.role);

        if (!me || (!me.id && !me._id)) {
            throw Error('Invalid user response');
        }

    } catch (error) {
        console.error('Failed to load user:', error.message);

        token = '';
        me = null;

        sessionStorage.removeItem('token');
    }

    refreshNav();
}

// Load all items
async function loadItems() {
    try {
        const query = new URLSearchParams(
            new FormData($('#filterForm'))
        );

        const items = await api('/items?' + query);

        $('#items').innerHTML = items.map(i => `
            <article class="item">

                ${i.image
                    ? `<img src="${safe(i.image)}" alt="Item photo">`
                    : ''
                }

                <h3>${safe(i.name)}</h3>

                <small>
                    ${safe(i.type)} ·
                    ${safe(i.category)} ·
                    ${safe(i.status)}
                </small>

                <p>${safe(i.description)}</p>

                <p>
                    📍 ${safe(i.location)} ·
                    ${new Date(i.date).toLocaleDateString()}
                </p>

                <small>
                    Reported by ${safe(i.owner?.name || 'User')}
                </small>

                <div class="actions">

                    ${token && i.status === 'open' && i.owner
                        ? `<button data-action="claim" data-id="${i._id}">
                            Claim
                           </button>`
                        : ''
                    }

                    ${token && (
                        me?.role === 'admin' ||
                        String(i.owner?._id) === String(me?.id) ||
                        String(i.owner?._id) === String(me?._id)
                    )
                        ? `
                            <button data-action="edit" data-id="${i._id}">
                                Edit
                            </button>

                            <button data-action="resolve" data-id="${i._id}">
                                Resolve
                            </button>

                            <button data-action="delete" data-id="${i._id}">
                                Delete
                            </button>
                          `
                        : ''
                    }

                </div>
            </article>
        `).join('') || '<p>No matching items.</p>';

    } catch (e) {
        notice(e.message);
    }
}

// Search and filter
$('#filterForm').onsubmit = e => {
    e.preventDefault();
    loadItems();
};
// Category filtering
document.querySelectorAll('[data-category]').forEach(button => {
    button.onclick = () => {
        const searchInput = $('#filterForm').elements.q;

        searchInput.value = button.dataset.category;

        show('explore');
        loadItems();

        document.querySelector('.listing-section')
            .scrollIntoView({ behavior: 'smooth' });
    };
});
// Navigation buttons
// Cancel report and return to Explore
$('#cancelReportBtn').onclick = () => {
    show('explore');
    loadItems();
};
// Hero Explore button
$('#heroExploreBtn').onclick = () => {
    show('explore');

    loadItems();

    document.querySelector('.listing-section')
        .scrollIntoView({ behavior: 'smooth' });
};
// Explore / Home navigation
$('#homeBtn').onclick = async () => {
    show('explore');
    await loadItems();
};

$('#authBtn').onclick = () => show('authSection');


$('#reportBtn').onclick = () => {
    if (requireLogin()) {
        $('#itemForm').reset();
        $('#itemForm').elements.editId.value = '';
        show('reportSection');
    }
};

$('#dashboardBtn').onclick = () => {
    if (requireLogin()) {
        loadDashboard();
    }
};

// Admin button
$('#adminBtn').onclick = () => {
    if (!token || String(me?.role || '').trim().toLowerCase() !== 'admin') {
        notice('Admin access required');
        return;
    }

    loadAdmin();
};

// Logout
$('#logoutBtn').onclick = () => {
    token = '';
    me = null;

    sessionStorage.removeItem('token');

    refreshNav();
    show('explore');
    loadItems();
};

// User registration
$('#registerForm').onsubmit = async e => {
    e.preventDefault();

    try {
        await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify(
                Object.fromEntries(new FormData(e.target))
            )
        });

        e.target.reset();
        notice('Registered. Now login.');

    } catch (err) {
        notice(err.message);
    }
};

// User login
$('#loginForm').onsubmit = async e => {
    e.preventDefault();

    try {
        const d = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify(
                Object.fromEntries(new FormData(e.target))
            )
        });

        if (!d.token) {
            throw Error('Login token was not received');
        }

        token = d.token;
        me = null;

        sessionStorage.setItem('token', token);

        // Load current user and role after login
        await loadMe();

        if (!token || !me) {
            throw Error('Unable to load account information');
        }

        refreshNav();

        show('explore');
        notice('Welcome, ' + me.name);

        await loadItems();

    } catch (err) {
        notice(err.message);
    }
};

// Add or update item
$('#itemForm').onsubmit = async e => {
    e.preventDefault();

    if (!requireLogin()) return;

    const fd = new FormData(e.target);
    const id = fd.get('editId');

    fd.delete('editId');

    try {
        if (id) {
            const obj = Object.fromEntries(fd);
            delete obj.image;

            await api('/items/' + id, {
                method: 'PUT',
                body: JSON.stringify(obj)
            });

        } else {
            await api('/items', {
                method: 'POST',
                body: fd
            });
        }

        e.target.reset();

        show('explore');
        notice('Item saved');

        await loadItems();

    } catch (err) {
        notice(err.message);
    }
};

// Custom claim form inside Findora
function askClaimReason() {
    return new Promise(resolve => {
        const dialog = document.createElement('dialog');
        dialog.className = 'findora-dialog';

        dialog.innerHTML = `
            <form class="claim-form">
                <h2>Submit a Claim</h2>

                <p>
                    Explain why this item belongs to you.
                    Do not share sensitive personal information.
                </p>

                <textarea
                    name="message"
                    placeholder="Enter your reason..."
                    rows="5"
                    maxlength="500"
                    required
                ></textarea>

                <div class="claim-buttons">
                    <button type="button" data-cancel>
                        Cancel
                    </button>

                    <button type="submit">
                        Submit Claim
                    </button>
                </div>
            </form>
        `;

        const style = document.createElement('style');
        style.textContent = `
            .findora-dialog {
                width: min(90%, 450px);
                border: none;
                border-radius: 14px;
                padding: 25px;
                box-shadow: 0 10px 40px #0004;
            }

            .findora-dialog::backdrop {
                background: #0008;
            }

            .claim-form h2 {
                margin-top: 0;
            }

            .claim-form textarea {
                width: 100%;
                box-sizing: border-box;
                padding: 12px;
                border: 1px solid #ccc;
                border-radius: 8px;
                font: inherit;
                resize: vertical;
            }

            .claim-buttons {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                margin-top: 15px;
            }

            .claim-buttons button {
                padding: 10px 18px;
                border: none;
                border-radius: 7px;
                cursor: pointer;
            }
        `;

        document.head.appendChild(style);

        const form = dialog.querySelector('form');
        const textarea = dialog.querySelector('textarea');

        form.onsubmit = e => {
            e.preventDefault();

            const message = textarea.value.trim();

            if (!message) {
                textarea.setCustomValidity(
                    'Please enter your reason.'
                );
                textarea.reportValidity();
                return;
            }

            dialog.close('submit');
        };

        textarea.oninput = () => {
            textarea.setCustomValidity('');
        };

        dialog.querySelector('[data-cancel]').onclick = () => {
            dialog.close('cancel');
        };

        dialog.addEventListener('close', () => {
            const message =
                dialog.returnValue === 'submit'
                    ? textarea.value.trim()
                    : '';

            dialog.remove();
            resolve(message);
        }, { once: true });

        document.body.appendChild(dialog);
        dialog.showModal();
        textarea.focus();
    });
}

// Item actions
$('#items').onclick = async e => {
    const b = e.target.closest('[data-action]');

    if (!b) return;

    const { action, id } = b.dataset;

    try {
        if (action === 'claim') {

            if (!requireLogin()) return;

            const message = await askClaimReason();

            if (!message) return;

            await api('/claims', {
                method: 'POST',
                body: JSON.stringify({
                    itemId: id,
                    message
                })
            });

            notice('Claim submitted');

        } else if (action === 'edit') {

            const i = await api('/items/' + id);
            const f = $('#itemForm');

            f.reset();

            for (const key of [
                'name',
                'category',
                'description',
                'location',
                'type'
            ]) {
                f.elements[key].value = i[key];
            }

            f.elements.date.value = i.date.slice(0, 10);
            f.elements.editId.value = id;

            show('reportSection');

        } else if (action === 'resolve') {

            await api('/items/' + id + '/status', {
                method: 'PATCH',
                body: JSON.stringify({
                    status: 'resolved'
                })
            });

            notice('Item marked as resolved');
            await loadItems();

        } else if (action === 'delete') {

            const confirmed = await showConfirm(
                'Delete this item and its claims?',
                'Delete'
            );

            if (!confirmed) return;

            await api('/items/' + id, {
                method: 'DELETE'
            });

            notice('Item deleted successfully');
            await loadItems();
        }

    } catch (err) {
        notice(err.message);
    }
};

// Display claim information
function claimHTML(c, review = false) {
    return `
        <div class="claim">

            <b>${safe(c.item?.name || 'Deleted item')}</b>
            · ${safe(c.status)}

            <p>${safe(c.message)}</p>

            <small>
                Claimant: ${safe(c.claimant?.name || 'You')}
            </small>

            ${review && c.status === 'pending'
                ? `
                    <div class="actions">

                        <button
                            data-claim="${c._id}"
                            data-status="approved">
                            Approve
                        </button>

                        <button
                            data-claim="${c._id}"
                            data-status="rejected">
                            Reject
                        </button>

                    </div>
                  `
                : ''
            }

        </div>
    `;
}

// User dashboard
async function loadDashboard() {
    try {
        const [d, claims] = await Promise.all([
            api('/dashboard'),
            api('/claims')
        ]);

        $('#myItems').innerHTML = d.items.map(i => `
            <div class="item">
                <b>${safe(i.name)}</b>
                <p>${safe(i.type)} · ${safe(i.status)}</p>
            </div>
        `).join('') || 'No listings';

        $('#myClaims').innerHTML =
            d.claims.map(c => claimHTML(c)).join('') || 'No claims';

        $('#incomingClaims').innerHTML =
            claims.filter(c =>
                String(c.item?.owner?._id || c.item?.owner) ===
                    String(me?.id || me?._id) &&
                String(c.claimant?._id || c.claimant) !==
                    String(me?.id || me?._id)
            ).map(c => claimHTML(c, true)).join('') ||
            'No incoming claims';

        show('dashboard');

    } catch (err) {
        notice(err.message);
    }
}

// Admin dashboard
async function loadAdmin() {
    // Frontend protection
    if (!token || String(me?.role || '').trim().toLowerCase() !== 'admin') {
        show('explore');
        notice('Admin access required');
        refreshNav();
        return;
    }

    try {
        const [stats, claims] = await Promise.all([
            api('/admin/stats'),
            api('/claims')
        ]);

        $('#stats').innerHTML = Object.entries(stats).map(([k, v]) => `
            <div class="panel">
                <h3>${safe(k)}</h3>
                <strong>${safe(v)}</strong>
            </div>
        `).join('');

        $('#adminClaims').innerHTML =
            claims.map(c => claimHTML(c, true)).join('') ||
            'No claims';

        show('admin');

    } catch (err) {
        notice(err.message);
        console.error('Admin dashboard error:', err);
    }
}

// Approve or reject claims
async function updateClaim(e) {
    const b = e.target.closest('[data-claim]');

    if (!b) return;

    try {
        await api('/claims/' + b.dataset.claim, {
            method: 'PATCH',
            body: JSON.stringify({
                status: b.dataset.status
            })
        });

        if ($('#admin').hidden) {
            await loadDashboard();
        } else {
            await loadAdmin();
        }

    } catch (err) {
        notice(err.message);
    }
}

$('#incomingClaims').onclick = updateClaim;
$('#adminClaims').onclick = updateClaim;

// Initialize application
refreshNav();
await loadMe();
await loadItems();
