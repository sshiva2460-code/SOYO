async function renderBookings() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading bookings</div>';

    try {
        const bookings = await api.get('/bookings');
        renderBookingsUI(bookings);
    } catch (err) {
        container.innerHTML = `<div class="card"><p style="color:var(--red)">${err.message}</p></div>`;
    }
}

function renderBookingsUI(bookings) {
    const container = document.getElementById('page-container');
    container.innerHTML = `
        <div class="page-header">
            <div>
                <div class="page-title">Booking <span>Register</span></div>
                <div class="page-sub">${bookings.length} total records</div>
            </div>
            <button class="btn btn-primary" onclick="showNewBookingModal()">+ New Booking</button>
        </div>

        <div class="filters">
            <select id="status-filter" onchange="applyBookingFilter()">
                <option value="">All Status</option>
                <option value="confirmed">Confirmed</option>
                <option value="checked_in">Checked In</option>
                <option value="checked_out">Checked Out</option>
                <option value="cancelled">Cancelled</option>
            </select>
            <input type="date" id="date-filter" onchange="applyBookingFilter()">
            <button class="btn btn-outline btn-sm" onclick="clearBookingFilter()">Clear</button>
        </div>

        <div class="card">
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Guest</th>
                            <th>Room</th>
                            <th>Check-in</th>
                            <th>Check-out</th>
                            <th>Nights</th>
                            <th>Total</th>
                            <th>Balance</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="booking-tbody">
                        ${bookings.map(bookingRow).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function bookingRow(b) {
    const actions = [];
    if (b.status === 'confirmed') {
        actions.push(`<button class="btn btn-sm btn-green" onclick="doCheckin(${b.booking_id})">Check-in</button>`);
        actions.push(`<button class="btn btn-sm btn-danger" onclick="cancelBooking(${b.booking_id})">Cancel</button>`);
    }
    if (b.status === 'checked_in') {
        actions.push(`<button class="btn btn-sm btn-outline" onclick="doCheckout(${b.booking_id})">Check-out</button>`);
    }
    actions.push(`<button class="btn btn-sm btn-outline" onclick="showBookingDetail(${b.booking_id})">View</button>`);

    return `
        <tr>
            <td style="color:var(--text-muted)">#${b.booking_id}</td>
            <td><div>${b.guest_name}</div><div style="font-size:11px;color:var(--text-muted)">${b.phone}</div></td>
            <td>${b.room_number} <span style="color:var(--text-muted);font-size:11px;text-transform:capitalize">${b.room_type}</span></td>
            <td>${fmtDate(b.check_in)}</td>
            <td>${fmtDate(b.check_out)}</td>
            <td style="text-align:center">${b.nights}</td>
            <td class="amount-sm">${fmtMoney(b.total_amount)}</td>
            <td class="amount-sm" style="color:${b.balance_due > 0 ? 'var(--red)' : 'var(--green)'}">${fmtMoney(b.balance_due)}</td>
            <td>${statusBadge(b.status)}</td>
            <td><div style="display:flex;gap:6px">${actions.join('')}</div></td>
        </tr>
    `;
}

async function applyBookingFilter() {
    const status = document.getElementById('status-filter').value;
    const date = document.getElementById('date-filter').value;
    let url = '/bookings?';
    if (status) url += `status=${status}&`;
    if (date) url += `date=${date}`;
    const bookings = await api.get(url);
    document.getElementById('booking-tbody').innerHTML = bookings.map(bookingRow).join('');
}

function clearBookingFilter() {
    document.getElementById('status-filter').value = '';
    document.getElementById('date-filter').value = '';
    applyBookingFilter();
}

async function doCheckin(id) {
    if (!confirm('Confirm check-in?')) return;
    await api.post(`/bookings/${id}/checkin`, {});
    showToast('Guest checked in!');
    renderBookings();
}

async function doCheckout(id) {
    if (!confirm('Confirm check-out?')) return;
    const res = await api.post(`/bookings/${id}/checkout`, {});
    showToast('Guest checked out. Final bill calculated.');

    openModal(`
        <div class="modal-title">Checkout Summary</div>
        <div class="info-row"><span class="info-label">Booking</span><span class="info-value">#${res.booking.booking_id}</span></div>
        <div class="info-row"><span class="info-label">Guest</span><span class="info-value">${res.booking.guest_name}</span></div>
        <div class="info-row"><span class="info-label">Room</span><span class="info-value">${res.booking.room_number}</span></div>
        <div class="info-row"><span class="info-label">Nights</span><span class="info-value">${res.booking.nights}</span></div>
        <div class="info-row"><span class="info-label">Total Bill</span><span class="info-value amount" style="color:var(--gold)">${fmtMoney(res.booking.total_amount)}</span></div>
        <div class="info-row"><span class="info-label">Already Paid</span><span class="info-value">${fmtMoney(res.total_paid)}</span></div>
        <div class="info-row"><span class="info-label">Balance Due</span><span class="info-value amount" style="color:var(--red)">${fmtMoney(res.booking.balance_due)}</span></div>
        <div class="form-actions">
            <button class="btn btn-primary" onclick="showRecordPaymentModal(${res.booking.booking_id}, ${res.booking.balance_due}); closeModal();">Collect Payment</button>
        </div>
    `);

    renderBookings();
}

async function cancelBooking(id) {
    if (!confirm('Cancel this booking?')) return;
    await api.put(`/bookings/${id}/cancel`, {});
    showToast('Booking cancelled');
    renderBookings();
}

async function showBookingDetail(id) {
    const bookings = await api.get('/bookings');
    const b = bookings.find(x => x.booking_id === id);
    const payments = await api.get(`/payments/booking/${id}`);

    openModal(`
        <div class="modal-title">Booking #${b.booking_id}</div>
        <div class="two-col" style="margin-bottom:16px">
            <div>
                <div class="info-row"><span class="info-label">Guest</span><span class="info-value">${b.guest_name}</span></div>
                <div class="info-row"><span class="info-label">Phone</span><span class="info-value">${b.phone}</span></div>
                <div class="info-row"><span class="info-label">Room</span><span class="info-value">${b.room_number} (${b.room_type})</span></div>
                <div class="info-row"><span class="info-label">Floor</span><span class="info-value">${b.floor}</span></div>
            </div>
            <div>
                <div class="info-row"><span class="info-label">Check-in</span><span class="info-value">${fmtDate(b.check_in)}</span></div>
                <div class="info-row"><span class="info-label">Check-out</span><span class="info-value">${fmtDate(b.check_out)}</span></div>
                <div class="info-row"><span class="info-label">Nights</span><span class="info-value">${b.nights}</span></div>
                <div class="info-row"><span class="info-label">Guests</span><span class="info-value">${b.adults} adults, ${b.children} children</span></div>
            </div>
        </div>

        <div class="info-row"><span class="info-label">Total Amount</span><span class="info-value amount" style="color:var(--gold)">${fmtMoney(b.total_amount)}</span></div>
        <div class="info-row"><span class="info-label">Advance Paid</span><span class="info-value">${fmtMoney(b.advance_paid)}</span></div>
        <div class="info-row"><span class="info-label">Balance Due</span><span class="info-value amount" style="color:var(--red)">${fmtMoney(b.balance_due)}</span></div>
        <div class="info-row"><span class="info-label">Status</span><span class="info-value">${statusBadge(b.status)}</span></div>
        ${b.special_requests ? `<div class="info-row"><span class="info-label">Requests</span><span class="info-value">${b.special_requests}</span></div>` : ''}

        ${payments.length ? `
            <div style="margin-top:20px">
                <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:var(--text-muted);margin-bottom:10px">Payment History</div>
                ${payments.map(p => `
                    <div class="info-row">
                        <span class="info-label">${fmtDate(p.paid_at)} · ${p.payment_mode}</span>
                        <span class="info-value" style="color:var(--green)">${fmtMoney(p.amount)} <span style="font-size:11px;color:var(--text-muted)">(${p.payment_type})</span></span>
                    </div>
                `).join('')}
            </div>
        ` : ''}

        <div class="form-actions">
            <button class="btn btn-outline" onclick="showAddServiceModal(${b.booking_id}); closeModal()">Add Service</button>
            <button class="btn btn-primary" onclick="showRecordPaymentModal(${b.booking_id}, ${b.balance_due}); closeModal()">Record Payment</button>
        </div>
    `);
}

async function showNewBookingModal() {
    const guests = await api.get('/guests');

    const today = new Date().toISOString().split('T')[0];
    const tmrw = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    openModal(`
        <div class="modal-title">New Booking</div>
        <div class="form-grid">
            <div class="form-group">
                <label>Guest</label>
                <select id="b-guest">
                    <option value="">Select guest</option>
                    ${guests.map(g => `<option value="${g.guest_id}">${g.full_name} — ${g.phone}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Room Type</label>
                <select id="b-room-type" onchange="loadAvailableRooms()">
                    <option value="">Any</option>
                    <option value="single">Single</option>
                    <option value="double">Double</option>
                    <option value="deluxe">Deluxe</option>
                    <option value="suite">Suite</option>
                </select>
            </div>
            <div class="form-group">
                <label>Check-in</label>
                <input type="date" id="b-checkin" value="${today}" onchange="loadAvailableRooms()">
            </div>
            <div class="form-group">
                <label>Check-out</label>
                <input type="date" id="b-checkout" value="${tmrw}" onchange="loadAvailableRooms()">
            </div>
            <div class="form-group">
                <label>Available Room</label>
                <select id="b-room"><option value="">Pick dates first</option></select>
            </div>
            <div class="form-group">
                <label>Adults</label>
                <input type="number" id="b-adults" value="1" min="1">
            </div>
            <div class="form-group">
                <label>Children</label>
                <input type="number" id="b-children" value="0" min="0">
            </div>
            <div class="form-group">
                <label>Advance Payment (₹)</label>
                <input type="number" id="b-advance" placeholder="0">
            </div>
            <div class="form-group">
                <label>Payment Mode</label>
                <select id="b-paymode">
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="net_banking">Net Banking</option>
                </select>
            </div>
            <div class="form-group full">
                <label>Special Requests</label>
                <textarea id="b-requests" placeholder="Any special requirements..."></textarea>
            </div>
        </div>
        <div class="form-actions">
            <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="submitBooking()">Confirm Booking</button>
        </div>
    `);

    loadAvailableRooms();
}

async function loadAvailableRooms() {
    const ci = document.getElementById('b-checkin')?.value;
    const co = document.getElementById('b-checkout')?.value;
    const type = document.getElementById('b-room-type')?.value;
    if (!ci || !co) return;

    let url = `/rooms/available?check_in=${ci}&check_out=${co}`;
    if (type) url += `&type=${type}`;

    const rooms = await api.get(url);
    const sel = document.getElementById('b-room');
    sel.innerHTML = rooms.length
        ? rooms.map(r => `<option value="${r.room_id}">${r.room_number} — ${r.room_type} — ${fmtMoney(r.price_per_night)}/night</option>`).join('')
        : '<option value="">No rooms available</option>';
}

async function submitBooking() {
    const data = {
        guest_id: document.getElementById('b-guest').value,
        room_id: document.getElementById('b-room').value,
        check_in: document.getElementById('b-checkin').value,
        check_out: document.getElementById('b-checkout').value,
        adults: document.getElementById('b-adults').value,
        children: document.getElementById('b-children').value,
        advance_paid: document.getElementById('b-advance').value,
        payment_mode: document.getElementById('b-paymode').value,
        special_requests: document.getElementById('b-requests').value
    };

    if (!data.guest_id || !data.room_id) {
        showToast('Select guest and room', 'error');
        return;
    }

    try {
        const res = await api.post('/bookings', data);
        closeModal();
        showToast(`Booking #${res.booking_id} confirmed! Total: ${fmtMoney(res.total_amount)}`);
        renderBookings();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
