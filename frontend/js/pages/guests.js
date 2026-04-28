async function renderGuests() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading guests</div>';
    const guests = await api.get('/guests');
    renderGuestsUI(guests);
}

function renderGuestsUI(guests) {
    const container = document.getElementById('page-container');
    container.innerHTML = `
        <div class="page-header">
            <div>
                <div class="page-title">Guest <span>Directory</span></div>
                <div class="page-sub">${guests.length} registered guests</div>
            </div>
            <button class="btn btn-primary" onclick="showAddGuestModal()">+ Register Guest</button>
        </div>

        <div class="filters">
            <input type="text" id="guest-search" placeholder="Search by name, phone or email..." style="min-width:300px" oninput="searchGuests(this.value)">
        </div>

        <div class="card">
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Phone</th>
                            <th>Email</th>
                            <th>ID Type</th>
                            <th>ID Number</th>
                            <th>Nationality</th>
                            <th>Registered</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody id="guests-tbody">
                        ${guests.map(guestRow).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function guestRow(g) {
    return `
        <tr>
            <td><strong>${g.full_name}</strong></td>
            <td>${g.phone}</td>
            <td style="color:var(--text-muted)">${g.email || '—'}</td>
            <td style="text-transform:capitalize">${g.id_type.replace('_', ' ')}</td>
            <td style="font-family:monospace;font-size:12px">${g.id_number}</td>
            <td>${g.nationality}</td>
            <td style="color:var(--text-muted)">${fmtDate(g.created_at)}</td>
            <td><button class="btn btn-sm btn-outline" onclick="showGuestHistory(${g.guest_id})">History</button></td>
        </tr>
    `;
}

let searchTimeout;
async function searchGuests(val) {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(async () => {
        const guests = await api.get(`/guests${val ? '?search=' + encodeURIComponent(val) : ''}`);
        document.getElementById('guests-tbody').innerHTML = guests.map(guestRow).join('');
    }, 300);
}

async function showGuestHistory(id) {
    const { guest, history } = await api.get(`/guests/${id}`);
    openModal(`
        <div class="modal-title">${guest.full_name}</div>
        <div class="two-col" style="margin-bottom:16px">
            <div>
                <div class="info-row"><span class="info-label">Phone</span><span class="info-value">${guest.phone}</span></div>
                <div class="info-row"><span class="info-label">Email</span><span class="info-value">${guest.email || '—'}</span></div>
                <div class="info-row"><span class="info-label">Nationality</span><span class="info-value">${guest.nationality}</span></div>
            </div>
            <div>
                <div class="info-row"><span class="info-label">ID Type</span><span class="info-value" style="text-transform:capitalize">${guest.id_type.replace('_',' ')}</span></div>
                <div class="info-row"><span class="info-label">ID Number</span><span class="info-value">${guest.id_number}</span></div>
                <div class="info-row"><span class="info-label">Address</span><span class="info-value">${guest.address || '—'}</span></div>
            </div>
        </div>
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:var(--text-muted);margin-bottom:12px">Booking History (${history.length})</div>
        ${history.length ? `
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr><th>#</th><th>Room</th><th>Check-in</th><th>Check-out</th><th>Total</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                        ${history.map(b => `
                            <tr>
                                <td style="color:var(--text-muted)">${b.booking_id}</td>
                                <td>${b.room_number}</td>
                                <td>${fmtDate(b.check_in)}</td>
                                <td>${fmtDate(b.check_out)}</td>
                                <td class="amount-sm">${fmtMoney(b.total_amount)}</td>
                                <td>${statusBadge(b.status)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        ` : '<p style="color:var(--text-muted);font-size:13px">No booking history yet.</p>'}
    `);
}

function showAddGuestModal() {
    openModal(`
        <div class="modal-title">Register Guest</div>
        <div class="form-grid">
            <div class="form-group full">
                <label>Full Name</label>
                <input id="gn" placeholder="Enter full name">
            </div>
            <div class="form-group">
                <label>Phone</label>
                <input id="gp" placeholder="10-digit mobile number">
            </div>
            <div class="form-group">
                <label>Email (optional)</label>
                <input id="ge" type="email" placeholder="email@example.com">
            </div>
            <div class="form-group">
                <label>ID Type</label>
                <select id="git">
                    <option value="aadhar">Aadhar Card</option>
                    <option value="passport">Passport</option>
                    <option value="driving_license">Driving License</option>
                    <option value="voter_id">Voter ID</option>
                </select>
            </div>
            <div class="form-group">
                <label>ID Number</label>
                <input id="gid" placeholder="ID document number">
            </div>
            <div class="form-group">
                <label>Nationality</label>
                <input id="gnat" value="Indian">
            </div>
            <div class="form-group full">
                <label>Address</label>
                <textarea id="ga" placeholder="Full address"></textarea>
            </div>
        </div>
        <div class="form-actions">
            <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="submitAddGuest()">Register</button>
        </div>
    `);
}

async function submitAddGuest() {
    const data = {
        full_name: document.getElementById('gn').value,
        phone: document.getElementById('gp').value,
        email: document.getElementById('ge').value,
        id_type: document.getElementById('git').value,
        id_number: document.getElementById('gid').value,
        nationality: document.getElementById('gnat').value,
        address: document.getElementById('ga').value
    };

    if (!data.full_name || !data.phone || !data.id_number) {
        showToast('Fill required fields', 'error');
        return;
    }

    try {
        await api.post('/guests', data);
        closeModal();
        showToast('Guest registered!');
        renderGuests();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
