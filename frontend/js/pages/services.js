async function renderServices() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading</div>';

    const [services, orders] = await Promise.all([api.get('/services'), api.get('/service-orders')]);

    container.innerHTML = `
        <div class="page-header">
            <div>
                <div class="page-title">Service <span>Orders</span></div>
                <div class="page-sub">Room services & amenities</div>
            </div>
            <button class="btn btn-primary" onclick="showAddServiceModal(null)">+ New Order</button>
        </div>

        <div class="two-col">
            <div class="card">
                <div class="card-title">Service Catalog</div>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Service</th><th>Category</th><th>Price</th></tr></thead>
                        <tbody>
                            ${services.map(s => `
                                <tr>
                                    <td>${s.service_name}</td>
                                    <td>${statusBadge(s.category)}</td>
                                    <td class="amount-sm">${fmtMoney(s.price)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="card">
                <div class="card-title">Pending Orders</div>
                <div id="orders-list">
                    ${orders.filter(o => o.status === 'pending').map(orderCard).join('') || '<p style="color:var(--text-muted);font-size:13px">No pending orders.</p>'}
                </div>
            </div>
        </div>

        <div class="card">
            <div class="card-title">All Orders</div>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr><th>Guest</th><th>Room</th><th>Service</th><th>Qty</th><th>Total</th><th>Time</th><th>Status</th><th></th></tr>
                    </thead>
                    <tbody>
                        ${orders.map(o => `
                            <tr>
                                <td>${o.guest_name}</td>
                                <td>${o.room_number}</td>
                                <td>${o.service_name}</td>
                                <td style="text-align:center">${o.quantity}</td>
                                <td class="amount-sm">${fmtMoney(o.total_price)}</td>
                                <td style="color:var(--text-muted)">${new Date(o.order_time).toLocaleString('en-IN')}</td>
                                <td>${statusBadge(o.status)}</td>
                                <td>
                                    ${o.status === 'pending' ? `<button class="btn btn-sm btn-green" onclick="markDelivered(${o.order_id})">Deliver</button>` : ''}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function orderCard(o) {
    return `
        <div style="border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;align-items:start">
                <div>
                    <div style="font-weight:500">${o.service_name}</div>
                    <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${o.guest_name} · Room ${o.room_number}</div>
                </div>
                <span class="amount-sm" style="color:var(--gold)">${fmtMoney(o.total_price)}</span>
            </div>
            <div style="margin-top:8px">
                <button class="btn btn-sm btn-green" onclick="markDelivered(${o.order_id})">Mark Delivered</button>
            </div>
        </div>
    `;
}

async function markDelivered(id) {
    await api.put(`/service-orders/${id}/status`, { status: 'delivered' });
    showToast('Marked as delivered');
    renderServices();
}

async function showAddServiceModal(bookingId) {
    const [services, bookings] = await Promise.all([
        api.get('/services'),
        api.get('/bookings?status=checked_in')
    ]);

    openModal(`
        <div class="modal-title">Add Service Order</div>
        <div class="form-grid">
            <div class="form-group full">
                <label>Booking (Checked-in Guests)</label>
                <select id="so-booking">
                    ${bookingId
                        ? `<option value="${bookingId}">Booking #${bookingId}</option>`
                        : bookings.map(b => `<option value="${b.booking_id}">#${b.booking_id} — ${b.guest_name} (Room ${b.room_number})</option>`).join('')
                    }
                </select>
            </div>
            <div class="form-group full">
                <label>Service</label>
                <select id="so-service">
                    ${services.map(s => `<option value="${s.service_id}">${s.service_name} — ${fmtMoney(s.price)}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Quantity</label>
                <input type="number" id="so-qty" value="1" min="1">
            </div>
            <div class="form-group">
                <label>Notes</label>
                <input id="so-notes" placeholder="Any instructions...">
            </div>
        </div>
        <div class="form-actions">
            <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="submitServiceOrder()">Place Order</button>
        </div>
    `);
}

async function submitServiceOrder() {
    const data = {
        booking_id: document.getElementById('so-booking').value,
        service_id: document.getElementById('so-service').value,
        quantity: document.getElementById('so-qty').value,
        notes: document.getElementById('so-notes').value
    };
    try {
        const res = await api.post('/service-orders', data);
        closeModal();
        showToast(`Order placed! Total: ${fmtMoney(res.total_price)}`);
        renderServices();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
