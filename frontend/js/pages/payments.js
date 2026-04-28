async function renderPayments() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading</div>';

    const { daily, monthly } = await api.get('/payments/revenue');

    container.innerHTML = `
        <div class="page-header">
            <div>
                <div class="page-title">Revenue & <span>Payments</span></div>
                <div class="page-sub">Financial overview</div>
            </div>
            <button class="btn btn-primary" onclick="showRecordPaymentModal(null, 0)">+ Record Payment</button>
        </div>

        <div class="stats-grid" style="grid-template-columns:repeat(4,1fr)">
            <div class="stat-card">
                <div class="stat-label">Today</div>
                <div class="stat-value gold" style="font-size:22px">
                    ${fmtMoney(daily[0]?.total_revenue || 0)}
                </div>
                <div class="stat-meta">${daily[0]?.transactions || 0} transactions</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Cash</div>
                <div class="stat-value" style="font-size:20px">${fmtMoney(daily[0]?.cash_revenue || 0)}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">UPI</div>
                <div class="stat-value blue" style="font-size:20px">${fmtMoney(daily[0]?.upi_revenue || 0)}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Card</div>
                <div class="stat-value green" style="font-size:20px">${fmtMoney(daily[0]?.card_revenue || 0)}</div>
            </div>
        </div>

        <div class="two-col">
            <div class="card">
                <div class="card-title">Daily Revenue (Last 30 Days)</div>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Date</th><th>Revenue</th><th>Transactions</th><th>Cash</th><th>UPI</th></tr></thead>
                        <tbody>
                            ${daily.map(d => `
                                <tr>
                                    <td>${fmtDate(d.date)}</td>
                                    <td class="amount-sm" style="color:var(--gold)">${fmtMoney(d.total_revenue)}</td>
                                    <td style="text-align:center">${d.transactions}</td>
                                    <td>${fmtMoney(d.cash_revenue)}</td>
                                    <td>${fmtMoney(d.upi_revenue)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="card">
                <div class="card-title">Monthly Revenue</div>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Month</th><th>Revenue</th><th>Transactions</th></tr></thead>
                        <tbody>
                            ${monthly.map(m => {
                                const monthName = new Date(2024, m.month - 1).toLocaleString('en-IN', { month: 'long' });
                                return `
                                    <tr>
                                        <td>${monthName} ${m.year}</td>
                                        <td class="amount-sm" style="color:var(--gold)">${fmtMoney(m.revenue)}</td>
                                        <td>${m.transactions}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

async function showRecordPaymentModal(bookingId, balance) {
    let bookingsHtml = '';
    if (!bookingId) {
        const bookings = await api.get('/bookings?status=checked_in');
        bookingsHtml = `
            <div class="form-group full">
                <label>Booking</label>
                <select id="pay-booking">
                    ${bookings.map(b => `<option value="${b.booking_id}">#${b.booking_id} — ${b.guest_name} (Room ${b.room_number}) · Due: ${fmtMoney(b.balance_due)}</option>`).join('')}
                </select>
            </div>
        `;
    }

    openModal(`
        <div class="modal-title">Record Payment</div>
        <div class="form-grid">
            ${bookingId
                ? `<input type="hidden" id="pay-booking" value="${bookingId}">`
                : bookingsHtml
            }
            <div class="form-group">
                <label>Amount (₹)</label>
                <input type="number" id="pay-amount" value="${balance || ''}" placeholder="Enter amount">
            </div>
            <div class="form-group">
                <label>Payment Mode</label>
                <select id="pay-mode">
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="net_banking">Net Banking</option>
                </select>
            </div>
            <div class="form-group">
                <label>Payment Type</label>
                <select id="pay-type">
                    <option value="advance">Advance</option>
                    <option value="partial">Partial</option>
                    <option value="full">Full & Final</option>
                    <option value="service">Service Charge</option>
                </select>
            </div>
            <div class="form-group">
                <label>Transaction Ref (optional)</label>
                <input id="pay-ref" placeholder="UPI/Card reference">
            </div>
        </div>
        <div class="form-actions">
            <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="submitPayment()">Record</button>
        </div>
    `);
}

async function submitPayment() {
    const data = {
        booking_id: document.getElementById('pay-booking').value,
        amount: document.getElementById('pay-amount').value,
        payment_mode: document.getElementById('pay-mode').value,
        payment_type: document.getElementById('pay-type').value,
        transaction_ref: document.getElementById('pay-ref').value
    };
    try {
        await api.post('/payments', data);
        closeModal();
        showToast('Payment recorded!');
        if (window.currentPage === 'payments') renderPayments();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
