document.addEventListener('DOMContentLoaded', () => {
    checkAuth();

    // Menu Navigation
    document.getElementById('menu-home').addEventListener('click', () => showView('view-home'));
    document.getElementById('menu-zones').addEventListener('click', () => {
        showView('view-zones');
        loadZones();
    });
    document.getElementById('menu-tariffs').addEventListener('click', () => {
        showView('view-tariffs');
        loadTariffs();
    });
    document.getElementById('menu-tickets').addEventListener('click', () => {
        showView('view-tickets');
        loadTicketStats();
    });
    document.getElementById('menu-logout').addEventListener('click', logout);

    // Add Zone Form
    document.getElementById('addZoneForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            name: document.getElementById('zone-name').value,
            description: document.getElementById('zone-desc').value,
            ip_dns_vpn: document.getElementById('zone-ip').value,
            contact: document.getElementById('zone-contact').value,
            location: document.getElementById('zone-location').value
        };

        const res = await fetch('/api/zones', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            closeAddZoneModal();
            loadZones();
        } else {
            alert('Erreur lors de la création de la zone');
        }
    });

    // Add Tariff Form
    document.getElementById('addTariffForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            wifi_zone_id: document.getElementById('tariff-zone-select').value,
            name: document.getElementById('tariff-name').value,
            duration: document.getElementById('tariff-duration').value,
            price: document.getElementById('tariff-price').value
        };

        const res = await fetch('/api/tariffs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            closeAddTariffModal();
            loadTariffs();
        } else {
            alert('Erreur lors de la création du tarif');
        }
    });

    // Import Ticket Form
    document.getElementById('importTicketForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('wifi_zone_id', document.getElementById('import-zone-select').value);
        formData.append('tariff_id', document.getElementById('import-tariff-select').value);
        formData.append('csv', document.getElementById('import-file').files[0]);

        const res = await fetch('/api/tickets/import', {
            method: 'POST',
            body: formData
        });

        if (res.ok) {
            const data = await res.json();
            alert('Import réussi : ' + data.count + ' tickets');
            closeImportTicketModal();
            loadTicketStats();
        } else {
            alert('Erreur lors de l\'import');
        }
    });
});

async function checkAuth() {
    try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
            window.location.href = 'login.html';
            return;
        }
        const data = await res.json();
        document.getElementById('user-email').textContent = data.user.email;
        document.getElementById('stat-balance').textContent = data.user.balance + ' FCFA';
    } catch (e) {
        window.location.href = 'login.html';
    }
}

function showView(viewId) {
    document.querySelectorAll('.content > div').forEach(div => div.style.display = 'none');
    const view = document.getElementById(viewId);
    if(view) view.style.display = 'block';
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = 'login.html';
}

// Zones Functions
async function loadZones() {
    const res = await fetch('/api/zones');
    const data = await res.json();
    const tbody = document.querySelector('#zones-table tbody');
    tbody.innerHTML = '';

    data.zones.forEach(zone => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${zone.name}</td>
            <td>${zone.description || ''}</td>
            <td>${zone.contact || ''}</td>
            <td><code>${zone.integration_code}</code></td>
            <td>
                <button onclick="deleteZone(${zone.id})">Supprimer</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.showAddZoneModal = function() {
    document.getElementById('addZoneModal').style.display = 'flex';
}

window.closeAddZoneModal = function() {
    document.getElementById('addZoneModal').style.display = 'none';
}

window.deleteZone = async function(id) {
    if(!confirm('Voulez-vous vraiment supprimer cette zone ?')) return;
    await fetch('/api/zones/' + id, { method: 'DELETE' });
    loadZones();
}

// Tariff Functions
async function loadTariffs() {
    const res = await fetch('/api/tariffs');
    const data = await res.json();
    const tbody = document.querySelector('#tariffs-table tbody');
    tbody.innerHTML = '';

    data.tariffs.forEach(tariff => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${tariff.zone_name}</td>
            <td>${tariff.name}</td>
            <td>${tariff.duration}</td>
            <td>${tariff.price} FCFA</td>
        `;
        tbody.appendChild(tr);
    });
}

window.showAddTariffModal = async function() {
    const res = await fetch('/api/zones');
    const data = await res.json();
    const select = document.getElementById('tariff-zone-select');
    select.innerHTML = '';
    data.zones.forEach(zone => {
        const option = document.createElement('option');
        option.value = zone.id;
        option.textContent = zone.name;
        select.appendChild(option);
    });
    document.getElementById('addTariffModal').style.display = 'flex';
}

window.closeAddTariffModal = function() {
    document.getElementById('addTariffModal').style.display = 'none';
}

// Ticket Functions
window.showImportTicketModal = async function() {
    const res = await fetch('/api/zones');
    const data = await res.json();
    const select = document.getElementById('import-zone-select');
    select.innerHTML = '<option value="">Sélectionner une zone</option>';
    data.zones.forEach(zone => {
        const option = document.createElement('option');
        option.value = zone.id;
        option.textContent = zone.name;
        select.appendChild(option);
    });
    document.getElementById('importTicketModal').style.display = 'flex';
}

window.closeImportTicketModal = function() {
    document.getElementById('importTicketModal').style.display = 'none';
}

window.loadTariffsForImport = async function() {
    const zoneId = document.getElementById('import-zone-select').value;
    if (!zoneId) return;
    const res = await fetch(`/api/tariffs?zone_id=${zoneId}`);
    const data = await res.json();
    const select = document.getElementById('import-tariff-select');
    select.innerHTML = '';
    data.tariffs.forEach(tariff => {
        const option = document.createElement('option');
        option.value = tariff.id;
        option.textContent = tariff.name + ' - ' + tariff.price + ' FCFA';
        select.appendChild(option);
    });
}

async function loadTicketStats() {
    const res = await fetch('/api/tickets/stats');
    const data = await res.json();
    document.getElementById('tickets-total').textContent = data.total;
    document.getElementById('tickets-sold').textContent = data.sold;
    document.getElementById('tickets-available').textContent = data.available;
}
