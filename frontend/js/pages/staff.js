async function renderStaff() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading</div>';
    const staff = await api.get('/staff');

    container.innerHTML = `
        <div class="page-header">
            <div>
                <div class="page-title">Staff <span>Directory</span></div>
                <div class="page-sub">${staff.length} active employees</div>
            </div>
            <button class="btn btn-primary" onclick="showAddStaffModal()">+ Add Staff</button>
        </div>

        <div class="card">
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr><th>Name</th><th>Role</th><th>Phone</th><th>Shift</th><th>Salary</th><th>Joined</th></tr>
                    </thead>
                    <tbody>
                        ${staff.map(s => `
                            <tr>
                                <td>
                                    <div style="display:flex;align-items:center;gap:10px">
                                        <div class="user-avatar">${s.full_name[0]}</div>
                                        <div>
                                            <div>${s.full_name}</div>
                                            <div style="font-size:11px;color:var(--text-muted)">${s.email || ''}</div>
                                        </div>
                                    </div>
                                </td>
                                <td style="text-transform:capitalize">${s.role}</td>
                                <td>${s.phone || '—'}</td>
                                <td style="text-transform:capitalize">${s.shift}</td>
                                <td class="amount-sm">${fmtMoney(s.salary)}</td>
                                <td style="color:var(--text-muted)">${fmtDate(s.joined_date)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function showAddStaffModal() {
    openModal(`
        <div class="modal-title">Add Staff Member</div>
        <div class="form-grid">
            <div class="form-group full">
                <label>Full Name</label>
                <input id="sf-name" placeholder="Full name">
            </div>
            <div class="form-group">
                <label>Role</label>
                <select id="sf-role">
                    <option value="receptionist">Receptionist</option>
                    <option value="manager">Manager</option>
                    <option value="housekeeping">Housekeeping</option>
                    <option value="chef">Chef</option>
                    <option value="security">Security</option>
                </select>
            </div>
            <div class="form-group">
                <label>Shift</label>
                <select id="sf-shift">
                    <option value="morning">Morning</option>
                    <option value="evening">Evening</option>
                    <option value="night">Night</option>
                </select>
            </div>
            <div class="form-group">
                <label>Phone</label>
                <input id="sf-phone" placeholder="Mobile number">
            </div>
            <div class="form-group">
                <label>Email (optional)</label>
                <input id="sf-email" type="email" placeholder="work email">
            </div>
            <div class="form-group">
                <label>Salary (₹)</label>
                <input id="sf-salary" type="number" placeholder="Monthly salary">
            </div>
            <div class="form-group">
                <label>Joining Date</label>
                <input type="date" id="sf-date" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="form-actions">
            <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="submitStaff()">Add</button>
        </div>
    `);
}

async function submitStaff() {
    const data = {
        full_name: document.getElementById('sf-name').value,
        role: document.getElementById('sf-role').value,
        shift: document.getElementById('sf-shift').value,
        phone: document.getElementById('sf-phone').value,
        email: document.getElementById('sf-email').value,
        salary: document.getElementById('sf-salary').value,
        joined_date: document.getElementById('sf-date').value
    };
    try {
        await api.post('/staff', data);
        closeModal();
        showToast('Staff member added');
        renderStaff();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
