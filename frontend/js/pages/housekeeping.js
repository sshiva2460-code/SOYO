async function renderHousekeeping() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading</div>';
    const [tasks, rooms, staff] = await Promise.all([
        api.get('/housekeeping'),
        api.get('/rooms'),
        api.get('/staff')
    ]);

    const hkStaff = staff.filter(s => s.role === 'housekeeping');

    container.innerHTML = `
        <div class="page-header">
            <div>
                <div class="page-title">House<span>keeping</span></div>
                <div class="page-sub">${tasks.filter(t => t.status === 'pending').length} pending tasks</div>
            </div>
            <button class="btn btn-primary" onclick="showAddTaskModal(${JSON.stringify(rooms).replace(/"/g,'&quot;')}, ${JSON.stringify(hkStaff).replace(/"/g,'&quot;')})">+ Schedule Task</button>
        </div>

        <div class="card">
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr><th>Room</th><th>Floor</th><th>Task</th><th>Assigned To</th><th>Scheduled</th><th>Status</th><th></th></tr>
                    </thead>
                    <tbody>
                        ${tasks.map(t => `
                            <tr>
                                <td><strong>${t.room_number}</strong></td>
                                <td>Floor ${t.floor}</td>
                                <td style="text-transform:capitalize">${t.task_type}</td>
                                <td>${t.assigned_to_name || '<span style="color:var(--text-muted)">Unassigned</span>'}</td>
                                <td>${fmtDate(t.scheduled_date)}</td>
                                <td>${statusBadge(t.status)}</td>
                                <td>
                                    ${t.status !== 'done' ? `
                                        ${t.status === 'pending' ? `<button class="btn btn-sm btn-blue" style="background:rgba(91,155,213,0.15);color:var(--blue);border:1px solid rgba(91,155,213,0.3)" onclick="updateTask(${t.task_id}, 'in_progress')">Start</button>` : ''}
                                        ${t.status === 'in_progress' ? `<button class="btn btn-sm btn-green" onclick="updateTask(${t.task_id}, 'done')">Complete</button>` : ''}
                                    ` : '<span style="color:var(--text-muted);font-size:12px">Done</span>'}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

async function updateTask(id, status) {
    await api.put(`/housekeeping/${id}`, { status });
    showToast(`Task marked as ${status.replace('_',' ')}`);
    renderHousekeeping();
}

function showAddTaskModal(rooms, staff) {
    const today = new Date().toISOString().split('T')[0];
    openModal(`
        <div class="modal-title">Schedule Task</div>
        <div class="form-grid">
            <div class="form-group">
                <label>Room</label>
                <select id="hk-room">
                    ${rooms.map(r => `<option value="${r.room_id}">Room ${r.room_number} (${r.room_type})</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Task Type</label>
                <select id="hk-type">
                    <option value="cleaning">Cleaning</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inspection">Inspection</option>
                    <option value="turndown">Turndown</option>
                </select>
            </div>
            <div class="form-group">
                <label>Assign To</label>
                <select id="hk-staff">
                    <option value="">Unassigned</option>
                    ${staff.map(s => `<option value="${s.staff_id}">${s.full_name}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Scheduled Date</label>
                <input type="date" id="hk-date" value="${today}">
            </div>
            <div class="form-group full">
                <label>Notes</label>
                <textarea id="hk-notes" placeholder="Task instructions..."></textarea>
            </div>
        </div>
        <div class="form-actions">
            <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="submitTask()">Schedule</button>
        </div>
    `);
}

async function submitTask() {
    const data = {
        room_id: document.getElementById('hk-room').value,
        task_type: document.getElementById('hk-type').value,
        assigned_to: document.getElementById('hk-staff').value || null,
        scheduled_date: document.getElementById('hk-date').value,
        notes: document.getElementById('hk-notes').value
    };
    try {
        await api.post('/housekeeping', data);
        closeModal();
        showToast('Task scheduled');
        renderHousekeeping();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
