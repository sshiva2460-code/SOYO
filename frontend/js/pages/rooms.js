async function renderRooms() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading rooms</div>';

    try {
        const rooms = await api.get('/rooms');
        renderRoomsUI(rooms);
    } catch (err) {
        container.innerHTML = `<div class="card"><p style="color:var(--red)">${err.message}</p></div>`;
    }
}

function renderRoomsUI(rooms) {
    const container = document.getElementById('page-container');
    container.innerHTML = `
        <div class="page-header">
            <div>
                <div class="page-title">Room <span>Management</span></div>
                <div class="page-sub">${rooms.length} total rooms</div>
            </div>
            <div style="display:flex;gap:10px">
                <button class="btn btn-outline" onclick="filterRoomsBy('available')">Available</button>
                <button class="btn btn-outline" onclick="filterRoomsBy('occupied')">Occupied</button>
                <button class="btn btn-outline" onclick="filterRoomsBy('')">All</button>
                <button class="btn btn-primary" onclick="showAddRoomModal()">+ Add Room</button>
            </div>
        </div>

        <div id="rooms-grid" class="rooms-grid">
            ${rooms.map(roomCard).join('')}
        </div>
    `;
}

function roomCard(r) {
    return `
        <div class="room-card ${r.status}" onclick="showRoomDetail(${r.room_id})">
            <div class="room-number">${r.room_number}</div>
            <div class="room-type-label">${r.room_type} · Floor ${r.floor}</div>
            ${statusBadge(r.status)}
            <div style="margin-top:10px">
                <div class="room-price">${fmtMoney(r.price_per_night)}<span style="font-size:11px;color:var(--text-muted)">/night</span></div>
                <div class="room-floor">Max ${r.max_occupancy} guests</div>
            </div>
        </div>
    `;
}

async function filterRoomsBy(status) {
    const url = status ? `/rooms?status=${status}` : '/rooms';
    const rooms = await api.get(url);
    document.getElementById('rooms-grid').innerHTML = rooms.map(roomCard).join('');
}

async function showRoomDetail(id) {
    const rooms = await api.get('/rooms');
    const r = rooms.find(x => x.room_id === id);
    if (!r) return;

    openModal(`
        <div class="modal-title">Room ${r.room_number}</div>
        <div class="info-row"><span class="info-label">Type</span><span class="info-value" style="text-transform:capitalize">${r.room_type}</span></div>
        <div class="info-row"><span class="info-label">Floor</span><span class="info-value">${r.floor}</span></div>
        <div class="info-row"><span class="info-label">Price / Night</span><span class="info-value">${fmtMoney(r.price_per_night)}</span></div>
        <div class="info-row"><span class="info-label">Max Occupancy</span><span class="info-value">${r.max_occupancy}</span></div>
        <div class="info-row"><span class="info-label">Status</span><span class="info-value">${statusBadge(r.status)}</span></div>
        <div class="info-row"><span class="info-label">Amenities</span><span class="info-value">${r.amenities || '—'}</span></div>

        <div class="form-actions">
            <select id="room-status-select" style="width:auto">
                <option value="available" ${r.status==='available'?'selected':''}>Available</option>
                <option value="occupied" ${r.status==='occupied'?'selected':''}>Occupied</option>
                <option value="maintenance" ${r.status==='maintenance'?'selected':''}>Maintenance</option>
                <option value="reserved" ${r.status==='reserved'?'selected':''}>Reserved</option>
            </select>
            <button class="btn btn-primary" onclick="updateRoomStatus(${r.room_id})">Update Status</button>
        </div>
    `);
}

async function updateRoomStatus(id) {
    const status = document.getElementById('room-status-select').value;
    await api.put(`/rooms/${id}/status`, { status });
    closeModal();
    showToast('Room status updated');
    renderRooms();
}

function showAddRoomModal() {
    openModal(`
        <div class="modal-title">Add New Room</div>
        <div class="form-grid">
            <div class="form-group">
                <label>Room Number</label>
                <input id="rn" placeholder="e.g. 401">
            </div>
            <div class="form-group">
                <label>Type</label>
                <select id="rt">
                    <option value="single">Single</option>
                    <option value="double">Double</option>
                    <option value="deluxe">Deluxe</option>
                    <option value="suite">Suite</option>
                </select>
            </div>
            <div class="form-group">
                <label>Floor</label>
                <input id="rf" type="number" placeholder="4">
            </div>
            <div class="form-group">
                <label>Price / Night (₹)</label>
                <input id="rp" type="number" placeholder="3500">
            </div>
            <div class="form-group">
                <label>Max Occupancy</label>
                <input id="rm" type="number" value="2">
            </div>
            <div class="form-group">
                <label>Amenities</label>
                <input id="ra" placeholder="AC, TV, WiFi">
            </div>
        </div>
        <div class="form-actions">
            <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="submitAddRoom()">Add Room</button>
        </div>
    `);
}

async function submitAddRoom() {
    const data = {
        room_number: document.getElementById('rn').value,
        room_type: document.getElementById('rt').value,
        floor: document.getElementById('rf').value,
        price_per_night: document.getElementById('rp').value,
        max_occupancy: document.getElementById('rm').value,
        amenities: document.getElementById('ra').value
    };
    try {
        await api.post('/rooms', data);
        closeModal();
        showToast('Room added successfully');
        renderRooms();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
