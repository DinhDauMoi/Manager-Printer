// State
let appData = {
    kho: [], muc_in: [], may_in: [], sua_muc_in: [], sua_may_in: [], bao_cao: []
};
let API_URL = 'https://script.google.com/macros/s/AKfycbzmjQvnEz1c6a3naffg1m8Jy2VqgPSWPCD3bnLSAxAB_-VWQE-Ujs7RGpSAHg4JazEzHg/exec';

// DOM Elements
const loading = document.getElementById('loading');

// Navigation
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));

        item.classList.add('active');
        const target = item.getAttribute('data-target');
        document.getElementById(target).classList.add('active');

        document.getElementById('page-title').innerText = item.innerText.trim();

        // Re-render corresponding view
        renderView(target);
    });
});

document.getElementById('btn-refresh').addEventListener('click', loadData);

document.getElementById('btn-clear-data').addEventListener('click', () => {
    const pass = prompt('Nhập mật khẩu để xóa dữ liệu báo cáo:');
    if (pass) {
        apiCall('xoa_du_lieu', { mat_khau: pass }).then(() => {
            alert('Đã xóa dữ liệu!');
            loadData();
        });
    }
});

// Connection Status Helper
function updateConnectionStatus(isOnline) {
    const dot = document.getElementById('status-dot');
    const text = document.getElementById('status-text');
    if (!dot || !text) return;

    if (isOnline) {
        dot.classList.add('online');
        dot.classList.remove('offline');
        text.innerText = 'Đã kết nối dữ liệu';
    } else {
        dot.classList.remove('online');
        dot.classList.add('offline');
        text.innerText = 'Lỗi kết nối';
    }
}

// Toast notifications
function showToast(msg, isError = false) {
    const toast = document.getElementById('toast');
    toast.innerText = msg;
    toast.className = 'toast show' + (isError ? ' toast-error' : '');
    setTimeout(() => { toast.className = 'toast'; }, 2500);
}

// Mobile sidebar toggle
const btnMenu = document.getElementById('btn-menu');
const sidebar = document.querySelector('.sidebar');
const overlay = document.getElementById('sidebar-overlay');

function checkMobile() {
    if (window.innerWidth <= 900) {
        btnMenu.style.display = 'inline-flex';
    } else {
        btnMenu.style.display = 'none';
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
    }
}
btnMenu.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
});
overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
});
// Close sidebar when nav item clicked on mobile
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        if (window.innerWidth <= 900) {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        }
    });
});
window.addEventListener('resize', checkMobile);
checkMobile();

// API Helper — optimistic mode: no loading spinner for actions, only for initial load
async function apiCall(action, payload = {}, showSpinner = false) {
    if (!API_URL) {
        alert("Vui lòng cấu hình API URL trước!");
        return null;
    }
    if (showSpinner) loading.classList.add('active');
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify({ action, ...payload })
        });
        const result = await response.json();
        if (!result.success) throw new Error(result.error);
        updateConnectionStatus(true);
        return result.data;
    } catch (err) {
        updateConnectionStatus(false);
        showToast("Lỗi: " + err.message, true);
        console.error(err);
        return null;
    } finally {
        if (showSpinner) loading.classList.remove('active');
    }
}

// Background sync — fire API call without waiting, then refresh data
function apiCallBackground(action, payload = {}, successMsg = 'Đã lưu!') {
    showToast('⏳ Đang xử lý...');
    apiCall(action, payload).then(result => {
        if (result !== null) {
            showToast('✅ ' + successMsg);
        }
        // Always refresh data from server to stay in sync
        loadData(false);
    });
}

// Initial Load
async function loadData(showSpinner = true) {
    const data = await apiCall('get_all_data', {}, showSpinner);
    if (data) {
        appData = data;
        updateFilterDropdowns();
        const activeNav = document.querySelector('.nav-item.active').getAttribute('data-target');
        renderView(activeNav);
    }
}

function updateFilterDropdowns() {
    const options = '<option value="">Tất cả kho</option>' + appData.kho.map(k => `<option value="${k.id}">${k.ten_kho}</option>`).join('');
    
    ['dash-kho-filter', 'muc-kho-filter', 'may-kho-filter', 'stat-kho-filter'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            const currentVal = el.value;
            el.innerHTML = options;
            if (currentVal) el.value = currentVal;
        }
    });
}

// Authentication Logic
function checkAuth() {
    const isAuth = localStorage.getItem('printManagerAuth') === 'true';
    if (isAuth) {
        document.getElementById('login-container').style.display = 'none';
        document.getElementById('app-container').style.display = 'flex';
        if (API_URL) loadData(true);
    } else {
        document.getElementById('login-container').style.display = 'flex';
        document.getElementById('app-container').style.display = 'none';
    }
}

function handleLogin() {
    const pass = document.getElementById('login-password').value;
    if (pass === '220102171102' || pass === 'admin') { // Allowing both for convenience
        localStorage.setItem('printManagerAuth', 'true');
        checkAuth();
    } else {
        alert('Mật khẩu không đúng!');
    }
}

function handleLogout() {
    localStorage.removeItem('printManagerAuth');
    checkAuth();
}

// Init App
checkAuth();

// Render Views
function renderView(viewId) {
    if (viewId === 'kho') renderKho();
    if (viewId === 'muc-in') renderMucIn();
    if (viewId === 'may-in') renderMayIn();
    if (viewId === 'dashboard') renderDashboard();
    if (viewId === 'bao-cao') renderBaoCao();
}

function getKhoName(id) {
    const k = appData.kho.find(x => x.id == id || x.ten_kho == id); // Fallback for old data
    return k ? k.ten_kho : id;
}

// Loại mực của một mã mực (tra từ danh sách mực in chính); mực cũ chưa có loại thì trả ''
function getLoaiMuc(id_muc_in) {
    const m = appData.muc_in.find(x => String(x.id_muc_in) === String(id_muc_in));
    return m ? (m.loai_muc || '') : '';
}

// Convert any date value to yyyy-MM-dd string safely
function toDateStr(val) {
    if (!val) return '';
    const s = String(val);
    if (s.includes('T')) return s.split('T')[0];
    return s;
}

// Utility to render table grouped by Kho
function renderGroupedRows(data, renderRowFn, colspan) {
    if (!data || data.length === 0) {
        return `<tr><td colspan="${colspan}" style="text-align:center;">Chưa có dữ liệu</td></tr>`;
    }

    // Sort by kho name
    data.sort((a, b) => getKhoName(a.kho).localeCompare(getKhoName(b.kho)));

    let html = '';
    let currentKho = null;
    let rowNum = 0;

    data.forEach(item => {
        if (item.kho !== currentKho) {
            currentKho = item.kho;
            html += `<tr class="table-group-header"><td colspan="${colspan}">🏢 ${getKhoName(currentKho)}</td></tr>`;
        }
        rowNum++;
        html += renderRowFn(item, rowNum);
    });

    return html;
}

function renderKho() {
    const tbody = document.querySelector('#table-kho tbody');
    tbody.innerHTML = appData.kho.map((k, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${k.ten_kho}</td>
            <td>
                <button class="btn btn-sm btn-outline" onclick="editKho('${k.id}', '${k.ten_kho}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteKho('${k.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function renderMucIn() {
    const searchVal = (document.getElementById('muc-search')?.value || '').toLowerCase();
    const khoVal = document.getElementById('muc-kho-filter')?.value || '';

    const filteredData = appData.muc_in.filter(m => {
        const matchSearch = String(m.id_muc_in).toLowerCase().includes(searchVal);
        const matchKho = khoVal === '' || String(m.kho) === String(khoVal);
        return matchSearch && matchKho;
    });

    const tbody = document.querySelector('#table-muc-in tbody');
    tbody.innerHTML = renderGroupedRows(filteredData, (m, stt) => `
        <tr>
            <td>${stt}</td>
            <td><strong>${m.id_muc_in}</strong></td>
            <td>${m.loai_muc || ''}</td>
            <td>${getKhoName(m.kho)}</td>
            <td>
                <span class="badge ${m.trang_thai == 0 ? 'badge-success' : 'badge-danger'}" 
                      style="cursor:pointer" onclick="toggleTrangThaiMuc('${m.id_muc_in}', '${m.kho}', ${m.trang_thai})">
                    ${m.trang_thai == 0 ? 'Hoạt động' : 'Sửa chữa'}
                </span>
            </td>
            <td>${m.ghi_chu || ''}</td>
            <td>
                <button class="btn btn-sm btn-outline" onclick="showHistoryMuc('${m.id_muc_in}')" title="Lịch sử"><i class="fa-solid fa-clock-rotate-left"></i></button>
                <button class="btn btn-sm btn-outline" onclick="reportMuc('${m.id_muc_in}', '${m.kho}')" title="Báo bơm/hỏng"><i class="fa-solid fa-tools"></i></button>
                <button class="btn btn-sm btn-outline" onclick="editMucIn('${m.id_muc_in}', '${m.kho}', '${m.ghi_chu}', '${m.loai_muc || ''}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteMucIn('${m.id_muc_in}', '${m.kho}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `, 7);
}

function renderMayIn() {
    const searchVal = (document.getElementById('may-search')?.value || '').toLowerCase();
    const khoVal = document.getElementById('may-kho-filter')?.value || '';

    const filteredData = appData.may_in.filter(m => {
        const matchSearch = String(m.id_may_in).toLowerCase().includes(searchVal);
        const matchKho = khoVal === '' || String(m.kho) === String(khoVal);
        return matchSearch && matchKho;
    });

    const tbody = document.querySelector('#table-may-in tbody');
    tbody.innerHTML = renderGroupedRows(filteredData, (m, stt) => `
        <tr>
            <td>${stt}</td>
            <td><strong>${m.id_may_in}</strong></td>
            <td>${getKhoName(m.kho)}</td>
            <td>
                <span class="badge ${m.trang_thai == 0 ? 'badge-success' : 'badge-danger'}" 
                      style="cursor:pointer" onclick="toggleTrangThaiMay('${m.id_may_in}', '${m.kho}', ${m.trang_thai})">
                    ${m.trang_thai == 0 ? 'Hoạt động' : 'Sửa chữa'}
                </span>
            </td>
            <td>${m.ghi_chu || ''}</td>
            <td>
                <button class="btn btn-sm btn-outline" onclick="showHistoryMay('${m.id_may_in}')" title="Lịch sử"><i class="fa-solid fa-clock-rotate-left"></i></button>
                <button class="btn btn-sm btn-outline" onclick="reportMay('${m.id_may_in}', '${m.kho}')" title="Báo sửa"><i class="fa-solid fa-tools"></i></button>
                <button class="btn btn-sm btn-outline" onclick="editMayIn('${m.id_may_in}', '${m.kho}', '${m.ghi_chu}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteMayIn('${m.id_may_in}', '${m.kho}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `, 6);
}

function renderDashboard() {
    const today = new Date().toISOString().split('T')[0];
    const searchVal = (document.getElementById('dash-search')?.value || '').toLowerCase();
    const khoVal = document.getElementById('dash-kho-filter')?.value || '';

    let may_hong_today = appData.sua_may_in.filter(m => toDateStr(m.ngay_bao_hong) === today);
    let muc_bom_today = appData.sua_muc_in.filter(m => toDateStr(m.ngay_bom_muc) === today);

    document.getElementById('stat-may-hong').innerText = may_hong_today.length;
    document.getElementById('stat-bom-muc').innerText = muc_bom_today.length;

    // Apply dashboard filters
    may_hong_today = may_hong_today.filter(m => {
        const matchSearch = String(m.id_may_in_sua).toLowerCase().includes(searchVal);
        const matchKho = khoVal === '' || String(m.kho) === String(khoVal);
        return matchSearch && matchKho;
    });

    muc_bom_today = muc_bom_today.filter(m => {
        const matchSearch = String(m.id_muc_in_sua).toLowerCase().includes(searchVal);
        const matchKho = khoVal === '' || String(m.kho) === String(khoVal);
        return matchSearch && matchKho;
    });

    const tMay = document.querySelector('#table-dash-may-in tbody');
    tMay.innerHTML = renderGroupedRows(may_hong_today, (m, stt) => `
        <tr>
            <td>${stt}</td>
            <td>${m.id_may_in_sua}</td>
            <td>${getKhoName(m.kho)}</td>
            <td>
                <span class="badge ${m.thay_bao_lua ? 'badge-success' : 'badge-danger'}" style="cursor:pointer"
                      onclick="toggleMayPart('${m.id_may_in_sua}', '${m.kho}', 'bao_lua', ${m.thay_bao_lua ? 'true' : 'false'}, ${m.thay_rulo ? 'true' : 'false'}, ${m.bao_tri ? 'true' : 'false'})">
                    ${m.thay_bao_lua ? '✅ Đã thay' : '❌ Chưa'}
                </span>
            </td>
            <td>
                <span class="badge ${m.thay_rulo ? 'badge-success' : 'badge-danger'}" style="cursor:pointer"
                      onclick="toggleMayPart('${m.id_may_in_sua}', '${m.kho}', 'rulo', ${m.thay_bao_lua ? 'true' : 'false'}, ${m.thay_rulo ? 'true' : 'false'}, ${m.bao_tri ? 'true' : 'false'})">
                    ${m.thay_rulo ? '✅ Đã thay' : '❌ Chưa'}
                </span>
            </td>
            <td>
                <span class="badge ${m.bao_tri ? 'badge-success' : 'badge-danger'}" style="cursor:pointer"
                      onclick="toggleMayPart('${m.id_may_in_sua}', '${m.kho}', 'bao_tri', ${m.thay_bao_lua ? 'true' : 'false'}, ${m.thay_rulo ? 'true' : 'false'}, ${m.bao_tri ? 'true' : 'false'})">
                    ${m.bao_tri ? '✅ Đã bảo trì' : '❌ Chưa'}
                </span>
            </td>
            <td><small>${m.ghi_chu || ''}</small></td>
            <td>
                <button class="btn btn-sm btn-outline" onclick="editMayGhiChu('${m.id_may_in_sua}', '${m.kho}')" title="Sửa ghi chú"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-sm btn-danger" onclick="removeMayBaoSua('${m.id_may_in_sua}', '${m.kho}')" title="Xóa"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `, 8);

    const tMuc = document.querySelector('#table-dash-muc-in tbody');
    tMuc.innerHTML = renderGroupedRows(muc_bom_today, (m, stt) => `
        <tr>
            <td>${stt}</td>
            <td>${m.id_muc_in_sua}</td>
            <td>${getLoaiMuc(m.id_muc_in_sua)}</td>
            <td>${getKhoName(m.kho)}</td>
            <td>
                 <span class="badge ${m.tinh_trang_muc == 1 ? 'badge-success' : 'badge-danger'}" style="cursor:pointer"
                       onclick="toggleMucTinhTrang('${m.id_muc_in_sua}', '${m.kho}', ${m.tinh_trang_muc})">
                    ${m.tinh_trang_muc == 1 ? 'Còn mực' : 'Hết mực'}
                </span>
            </td>
            <td>
                <span class="badge ${m.thay_drum ? 'badge-success' : 'badge-danger'}" style="cursor:pointer"
                      onclick="toggleMucDrum('${m.id_muc_in_sua}', '${m.kho}')">
                    ${m.thay_drum ? '✅ Đã thay' : '❌ Chưa'}
                </span>
            </td>
            <td><small>${m.ghi_chu || ''}</small></td>
            <td>
                <button class="btn btn-sm btn-outline" onclick="editMucGhiChu('${m.id_muc_in_sua}', '${m.kho}')" title="Sửa ghi chú"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-sm btn-danger" onclick="removeMucBom('${m.id_muc_in_sua}', '${m.kho}')" title="Xóa"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `, 8);
}

function renderBaoCao() {
    const today = new Date().toISOString().split('T')[0];
    const report = appData.bao_cao.find(r => toDateStr(r.ngay) === today);
    document.getElementById('lbl-so-luong-muc').innerText = report ? report.so_luong : '0';
    document.getElementById('bc-so-luong').value = report ? report.so_luong : '';

    const statDateInput = document.getElementById('stat-date');
    if (!statDateInput.value) {
        statDateInput.value = today;
    }
    renderStatByDate();
}

function renderStatByDate() {
    const selectedDate = document.getElementById('stat-date').value;
    if (!selectedDate) return;
    
    const khoVal = document.getElementById('stat-kho-filter')?.value || '';

    let may_hong = appData.sua_may_in.filter(m => toDateStr(m.ngay_bao_hong) === selectedDate);
    let muc_bom = appData.sua_muc_in.filter(m => toDateStr(m.ngay_bom_muc) === selectedDate);
    
    if (khoVal) {
        may_hong = may_hong.filter(m => String(m.kho) === String(khoVal));
        muc_bom = muc_bom.filter(m => String(m.kho) === String(khoVal));
    }

    const report = appData.bao_cao.find(r => toDateStr(r.ngay) === selectedDate);

    document.getElementById('stat-date-may').innerText = may_hong.length;
    document.getElementById('stat-date-muc').innerText = muc_bom.length;
    document.getElementById('stat-date-nhap-muc').innerText = report ? report.so_luong : '0';

    const tMay = document.querySelector('#table-stat-may tbody');
    tMay.innerHTML = renderGroupedRows(may_hong, (m, stt) => `
        <tr>
            <td>${stt}</td>
            <td>${m.id_may_in_sua}</td>
            <td>${getKhoName(m.kho)}</td>
            <td><span class="badge ${m.thay_bao_lua ? 'badge-success' : 'badge-danger'}">${m.thay_bao_lua ? '✅ Đã thay' : '❌ Chưa'}</span></td>
            <td><span class="badge ${m.thay_rulo ? 'badge-success' : 'badge-danger'}">${m.thay_rulo ? '✅ Đã thay' : '❌ Chưa'}</span></td>
            <td><span class="badge ${m.bao_tri ? 'badge-success' : 'badge-danger'}">${m.bao_tri ? '✅ Đã bảo trì' : '❌ Chưa'}</span></td>
            <td><small>${m.ghi_chu || ''}</small></td>
        </tr>
    `, 7);

    const tMuc = document.querySelector('#table-stat-muc tbody');
    tMuc.innerHTML = renderGroupedRows(muc_bom, (m, stt) => `
        <tr>
            <td>${stt}</td>
            <td>${m.id_muc_in_sua}</td>
            <td>${getLoaiMuc(m.id_muc_in_sua)}</td>
            <td>${getKhoName(m.kho)}</td>
            <td><span class="badge ${m.thay_drum ? 'badge-success' : 'badge-danger'}">${m.thay_drum ? '✅ Đã thay' : '❌ Chưa'}</span></td>
            <td><small>${m.ghi_chu || ''}</small></td>
        </tr>
    `, 6);
}

// Attach event listener for date picker
document.getElementById('stat-date').addEventListener('change', renderStatByDate);

// Modals
function openModal(id) {
    document.getElementById(id).classList.add('active');
    if (id === 'modal-muc-in') {
        // Mở form Thêm mới (không phải Sửa): reset form về mặc định
        // (Loại mực về 6230, Mã nhập lại được) — sửa xong 1 lần trước đó
        // từng làm ô Mã bị khóa readOnly cho cả lần Thêm sau.
        if (!document.getElementById('muc-old-id').value) {
            document.getElementById('form-muc-in').reset();
            document.getElementById('muc-id').readOnly = false;
            document.getElementById('modal-muc-title').innerText = 'Thêm Mực In';
        }
    }
    if (id === 'modal-muc-in' || id === 'modal-may-in') {
        const selectId = id === 'modal-muc-in' ? 'muc-kho' : 'may-kho';
        document.getElementById(selectId).innerHTML = appData.kho.map(k => `<option value="${k.id}">${k.ten_kho}</option>`).join('');
    }
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

// Kho Actions
function submitKho() {
    const id = document.getElementById('kho-id').value;
    const ten = document.getElementById('kho-ten').value;
    const action = id ? 'sua_kho' : 'them_kho';
    apiCall(action, { id, ten_kho: ten }).then(() => {
        closeModal('modal-kho');
        document.getElementById('form-kho').reset();
        document.getElementById('kho-id').value = '';
        loadData();
    });
}
window.editKho = (id, ten) => {
    document.getElementById('kho-id').value = id;
    document.getElementById('kho-ten').value = ten;
    document.getElementById('modal-kho-title').innerText = 'Sửa Kho';
    openModal('modal-kho');
}
window.deleteKho = (id) => {
    if (confirm('Bạn có chắc muốn xóa kho này?')) {
        apiCallBackground('xoa_kho', { id }, 'Đã xóa kho!');
    }
}

// Muc In Actions
function submitMucIn() {
    const oldId = document.getElementById('muc-old-id').value;
    const oldKho = document.getElementById('muc-old-kho').value;
    const id = document.getElementById('muc-id').value;
    const kho = document.getElementById('muc-kho').value;
    const gc = document.getElementById('muc-ghi-chu').value;
    const loai = document.getElementById('muc-loai').value.trim() || '6230';

    if (oldId) {
        apiCallBackground('cap_nhat_muc_in', { old_id_muc_in: oldId, old_kho: oldKho, kho: kho, ghi_chu: gc, loai_muc: loai }, 'Đã cập nhật mực in!');
        closeModal('modal-muc-in');
        document.getElementById('form-muc-in').reset();
    } else {
        apiCallBackground('them_muc_in', { id_muc_in: id, kho, ghi_chu: gc, loai_muc: loai }, 'Đã thêm mực in!');
        closeModal('modal-muc-in');
        document.getElementById('form-muc-in').reset();
    }
}

window.editMucIn = (id, kho, gc, loai) => {
    document.getElementById('muc-old-id').value = id;
    document.getElementById('muc-old-kho').value = kho;
    document.getElementById('muc-id').value = id;
    document.getElementById('muc-id').readOnly = true;
    document.getElementById('muc-ghi-chu').value = gc || '';
    document.getElementById('muc-loai').value = loai || '6230';
    document.getElementById('modal-muc-title').innerText = 'Sửa Mực In';
    openModal('modal-muc-in');
    setTimeout(() => { document.getElementById('muc-kho').value = kho; }, 100);
}
window.deleteMucIn = (id, kho) => {
    if (confirm('Xóa mực in này?')) apiCallBackground('xoa_muc_in', { id_muc_in: id, kho }, 'Đã xóa mực in!');
}
window.toggleTrangThaiMuc = (id, kho, status) => {
    apiCallBackground('trang_thai_muc_in', { id_muc_in: id, kho, trang_thai: status }, 'Đã đổi trạng thái!');
}
window.reportMuc = (id, kho) => {
    apiCallBackground('them_muc_bom', { id_muc_in_sua: id, kho }, 'Đã thêm vào danh sách bơm!');
}

// May In Actions
function submitMayIn() {
    const oldId = document.getElementById('may-old-id').value;
    const oldKho = document.getElementById('may-old-kho').value;
    const id = document.getElementById('may-id').value;
    const kho = document.getElementById('may-kho').value;
    const gc = document.getElementById('may-ghi-chu').value;

    if (oldId) {
        apiCallBackground('cap_nhat_may_in', { old_id_may_in: oldId, old_kho: oldKho, kho: kho, ghi_chu: gc }, 'Đã cập nhật máy in!');
        closeModal('modal-may-in');
        document.getElementById('form-may-in').reset();
    } else {
        apiCallBackground('them_may_in', { id_may_in: id, kho, ghi_chu: gc }, 'Đã thêm máy in!');
        closeModal('modal-may-in');
        document.getElementById('form-may-in').reset();
    }
}

window.editMayIn = (id, kho, gc) => {
    document.getElementById('may-old-id').value = id;
    document.getElementById('may-old-kho').value = kho;
    document.getElementById('may-id').value = id;
    document.getElementById('may-id').readOnly = true;
    document.getElementById('may-ghi-chu').value = gc || '';
    document.getElementById('modal-may-title').innerText = 'Sửa Máy In';
    openModal('modal-may-in');
    setTimeout(() => { document.getElementById('may-kho').value = kho; }, 100);
}
window.deleteMayIn = (id, kho) => {
    if (confirm('Xóa máy in này?')) apiCallBackground('xoa_may_in', { id_may_in: id, kho }, 'Đã xóa máy in!');
}
window.toggleTrangThaiMay = (id, kho, status) => {
    apiCallBackground('trang_thai_may_in', { id_may_in: id, kho, trang_thai: status }, 'Đã đổi trạng thái!');
}
window.reportMay = (id, kho) => {
    apiCallBackground('them_may_in_sua', { id_may_in_sua: id, kho }, 'Đã thêm vào danh sách sửa!');
}

// Dashboard delete actions
window.removeMucBom = (id, kho) => {
    if (confirm('Xóa mực in ' + id + ' khỏi danh sách bơm hôm nay?')) {
        apiCallBackground('xoa_muc_in_bao_bom', { id_muc_in_sua: id, kho }, 'Đã xóa!');
    }
}
window.removeMayBaoSua = (id, kho) => {
    if (confirm('Xóa máy in ' + id + ' khỏi danh sách sửa hôm nay?')) {
        apiCallBackground('xoa_may_in_bao_sua', { id_may_in_sua: id, kho }, 'Đã xóa!');
    }
}

// Toggle individual printer parts (bao lua, rulo, bao tri)
window.toggleMayPart = (id, kho, part, curBaoLua, curRulo, curBaoTri) => {
    const entry = appData.sua_may_in.find(m => String(m.id_may_in_sua) == String(id) && String(m.kho) == String(kho));
    let baoLua = curBaoLua;
    let rulo = curRulo;
    let baoTri = curBaoTri;

    if (part === 'bao_lua') baoLua = !baoLua;
    if (part === 'rulo') rulo = !rulo;
    if (part === 'bao_tri') baoTri = !baoTri;

    apiCallBackground('bao_hong_thay_linh_kien_may_in', {
        id_may_in_sua: id,
        kho: kho,
        thay_bao_lua: baoLua,
        thay_rulo: rulo,
        bao_tri: baoTri,
        ghi_chu: entry ? (entry.ghi_chu || '') : ''
    }, 'Đã cập nhật!');
}

// Toggle drum for ink
window.toggleMucDrum = (id, kho) => {
    const entry = appData.sua_muc_in.find(m => String(m.id_muc_in_sua) == String(id) && String(m.kho) == String(kho));
    apiCallBackground('bao_hong_thay_linh_kien_muc_in', {
        id_muc_in_sua: id,
        kho: kho,
        thay_drum: entry ? !entry.thay_drum : true,
        ghi_chu: entry ? (entry.ghi_chu || '') : ''
    }, 'Đã cập nhật drum!');
}

// Toggle ink status (còn mực / hết mực)
window.toggleMucTinhTrang = (id, kho, current) => {
    apiCallBackground('con_muc', { id_muc_in_sua: id, kho, tinh_trang_muc: current }, 'Đã đổi tình trạng!');
}

// Edit notes on dashboard
window.editMayGhiChu = (id, kho) => {
    const entry = appData.sua_may_in.find(m => String(m.id_may_in_sua) == String(id) && String(m.kho) == String(kho));
    const note = prompt('Nhập ghi chú cho máy in ' + id + ':', entry ? (entry.ghi_chu || '') : '');
    if (note !== null) {
        apiCallBackground('bao_hong_thay_linh_kien_may_in', {
            id_may_in_sua: id,
            kho: kho,
            thay_bao_lua: entry ? !!entry.thay_bao_lua : false,
            thay_rulo: entry ? !!entry.thay_rulo : false,
            bao_tri: entry ? !!entry.bao_tri : false,
            ghi_chu: note
        }, 'Đã lưu ghi chú!');
    }
}

window.editMucGhiChu = (id, kho) => {
    const entry = appData.sua_muc_in.find(m => String(m.id_muc_in_sua) == String(id) && String(m.kho) == String(kho));
    const note = prompt('Nhập ghi chú cho mực in ' + id + ':', entry ? (entry.ghi_chu || '') : '');
    if (note !== null) {
        apiCallBackground('bao_hong_thay_linh_kien_muc_in', {
            id_muc_in_sua: id,
            kho: kho,
            thay_drum: entry ? !!entry.thay_drum : false,
            ghi_chu: note
        }, 'Đã lưu ghi chú!');
    }
}

// Báo cáo
document.getElementById('btn-save-sl').addEventListener('click', () => {
    const sl = document.getElementById('bc-so-luong').value;
    if (!sl) return;
    const today = new Date().toISOString().split('T')[0];
    const report = appData.bao_cao.find(r => toDateStr(r.ngay) === today);

    if (report) {
        apiCallBackground('cap_nhat_so_luong_muc', { so_luong: sl }, 'Đã cập nhật số lượng!');
    } else {
        apiCallBackground('them_so_luong_binh_muc', { so_luong: sl }, 'Đã lưu số lượng!');
    }
});

// --- History functions ---
window.showHistoryMuc = (id) => {
    const records = appData.sua_muc_in
        .filter(m => String(m.id_muc_in_sua) == String(id))
        .sort((a, b) => (toDateStr(b.ngay_bom_muc) || '').localeCompare(toDateStr(a.ngay_bom_muc) || ''));

    document.getElementById('history-title').innerText = 'Lịch sử sửa chữa - Mực in ' + id;
    document.getElementById('history-thead').innerHTML = '<tr><th>STT</th><th>Ngày</th><th>Kho</th><th>Tình trạng</th><th>Drum</th><th>Ghi chú</th></tr>';

    const tbody = document.querySelector('#table-history tbody');
    if (records.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Chưa có lịch sử</td></tr>';
    } else {
        tbody.innerHTML = records.map((m, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${toDateStr(m.ngay_bom_muc) || '—'}</td>
                <td>${getKhoName(m.kho)}</td>
                <td><span class="badge ${m.tinh_trang_muc == 1 ? 'badge-success' : 'badge-danger'}">${m.tinh_trang_muc == 1 ? 'Còn mực' : 'Hết mực'}</span></td>
                <td><span class="badge ${m.thay_drum ? 'badge-success' : 'badge-danger'}">${m.thay_drum ? '✅ Đã thay' : '❌ Chưa'}</span></td>
                <td><small>${m.ghi_chu || ''}</small></td>
            </tr>
        `).join('');
    }
    openModal('modal-history');
}

window.showHistoryMay = (id) => {
    const records = appData.sua_may_in
        .filter(m => String(m.id_may_in_sua) == String(id))
        .sort((a, b) => (toDateStr(b.ngay_bao_hong) || '').localeCompare(toDateStr(a.ngay_bao_hong) || ''));

    document.getElementById('history-title').innerText = 'Lịch sử sửa chữa - Máy in ' + id;
    document.getElementById('history-thead').innerHTML = '<tr><th>STT</th><th>Ngày</th><th>Kho</th><th>Bao lụa</th><th>Rulo</th><th>Bảo trì</th><th>Ghi chú</th></tr>';

    const tbody = document.querySelector('#table-history tbody');
    if (records.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Chưa có lịch sử</td></tr>';
    } else {
        tbody.innerHTML = records.map((m, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${toDateStr(m.ngay_bao_hong) || '—'}</td>
                <td>${getKhoName(m.kho)}</td>
                <td><span class="badge ${m.thay_bao_lua ? 'badge-success' : 'badge-danger'}">${m.thay_bao_lua ? '✅ Đã thay' : '❌ Chưa'}</span></td>
                <td><span class="badge ${m.thay_rulo ? 'badge-success' : 'badge-danger'}">${m.thay_rulo ? '✅ Đã thay' : '❌ Chưa'}</span></td>
                <td><span class="badge ${m.bao_tri ? 'badge-success' : 'badge-danger'}">${m.bao_tri ? '✅ Đã bảo trì' : '❌ Chưa'}</span></td>
                <td><small>${m.ghi_chu || ''}</small></td>
            </tr>
        `).join('');
    }
    openModal('modal-history');
}
