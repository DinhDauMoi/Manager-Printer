const SHEET_NAMES = ['kho', 'muc_in', 'may_in', 'sua_muc_in', 'sua_may_in', 'bao_cao'];

function getSheetSafe(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Không tìm thấy Google Sheets. Vui lòng tạo Apps Script từ Tiện ích mở rộng > Apps Script trong Google Sheets.");
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (name === 'kho') sheet.appendRow(['id', 'ten_kho']);
    if (name === 'muc_in') sheet.appendRow(['id_muc_in', 'kho', 'trang_thai', 'ghi_chu', 'loai_muc']);
    if (name === 'may_in') sheet.appendRow(['id_may_in', 'kho', 'trang_thai', 'ghi_chu']);
    if (name === 'sua_muc_in') sheet.appendRow(['id_muc_in_sua', 'kho', 'ngay_bom_muc', 'tinh_trang_muc', 'thay_drum', 'ghi_chu']);
    if (name === 'sua_may_in') sheet.appendRow(['id_may_in_sua', 'kho', 'ngay_bao_hong', 'thay_bao_lua', 'thay_rulo', 'bao_tri', 'ghi_chu']);
    if (name === 'bao_cao') sheet.appendRow(['ngay', 'so_luong']);
  }
  return sheet;
}

function setup() {
  SHEET_NAMES.forEach(name => getSheetSafe(name));
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    let result = { success: true };

    if (action === 'get_all_data') {
      result.data = getAllData();
    } else if (action === 'them_kho') {
      result.data = themKho(data.ten_kho);
    } else if (action === 'sua_kho') {
      result.data = suaKho(data.id, data.ten_kho);
    } else if (action === 'xoa_kho') {
      result.data = xoaKho(data.id);
    } else if (action === 'them_muc_in') {
      result.data = themMucIn(data.id_muc_in, data.kho, data.ghi_chu, data.loai_muc);
    } else if (action === 'cap_nhat_muc_in') {
      result.data = capNhatMucIn(data.old_id_muc_in, data.old_kho, data.kho, data.ghi_chu, data.loai_muc);
    } else if (action === 'trang_thai_muc_in') {
      result.data = trangThaiMucIn(data.id_muc_in, data.kho, data.trang_thai);
    } else if (action === 'xoa_muc_in') {
      result.data = xoaMucIn(data.id_muc_in, data.kho);
    } else if (action === 'them_may_in') {
      result.data = themMayIn(data.id_may_in, data.kho, data.ghi_chu);
    } else if (action === 'cap_nhat_may_in') {
      result.data = capNhatMayIn(data.old_id_may_in, data.old_kho, data.kho, data.ghi_chu);
    } else if (action === 'trang_thai_may_in') {
      result.data = trangThaiMayIn(data.id_may_in, data.kho, data.trang_thai);
    } else if (action === 'xoa_may_in') {
      result.data = xoaMayIn(data.id_may_in, data.kho);
    } else if (action === 'them_may_in_sua') {
      result.data = themMayInSua(data.id_may_in_sua, data.kho);
    } else if (action === 'xoa_may_in_bao_sua') {
      result.data = xoaMayInBaoSua(data.id_may_in_sua, data.kho);
    } else if (action === 'bao_hong_thay_linh_kien_may_in') {
      result.data = baoHongMayIn(data.id_may_in_sua, data.kho, data.thay_bao_lua, data.thay_rulo, data.bao_tri, data.ghi_chu);
    } else if (action === 'them_muc_bom') {
      result.data = themMucBom(data.id_muc_in_sua, data.kho);
    } else if (action === 'con_muc') {
      result.data = conMuc(data.id_muc_in_sua, data.kho, data.tinh_trang_muc);
    } else if (action === 'xoa_muc_in_bao_bom') {
      result.data = xoaMucInBaoBom(data.id_muc_in_sua, data.kho);
    } else if (action === 'bao_hong_thay_linh_kien_muc_in') {
      result.data = baoHongMucIn(data.id_muc_in_sua, data.kho, data.thay_drum, data.ghi_chu);
    } else if (action === 'chuyen_muc_in') {
      result.data = chuyenMucIn(data.id_muc_cu, data.kho_cu, data.id_muc_moi, data.kho_moi);
    } else if (action === 'them_so_luong_binh_muc') {
      result.data = themSoLuongMuc(data.so_luong);
    } else if (action === 'cap_nhat_so_luong_muc') {
      result.data = capNhatSoLuongMuc(data.so_luong);
    } else if (action === 'xoa_du_lieu') {
      if (data.mat_khau == '220102171102') {
        xoaDuLieu();
      } else {
        throw new Error("Mật khẩu không đúng");
      }
    } else {
      throw new Error("Hành động không hợp lệ");
    }

    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: error.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput("Web app is running. Make a POST request with JSON payload.");
}

// --- Helper Functions ---
// ID fields that should be auto-padded
const ID_FIELDS = ['id_muc_in', 'id_may_in', 'id_muc_in_sua', 'id_may_in_sua'];

function getSheetData(sheetName) {
  const sheet = getSheetSafe(sheetName);
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  const headers = data[0];
  const result = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const obj = {};
    headers.forEach((header, index) => {
      let val = row[index];
      // Convert Date objects to yyyy-MM-dd strings to avoid timezone shift
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
      }
      // Auto-pad ID fields
      if (ID_FIELDS.indexOf(header) !== -1) {
        val = padId(val);
      }
      obj[header] = val;
    });
    result.push(obj);
  }
  return result;
}

function getAllData() {
  const data = {};
  SHEET_NAMES.forEach(name => {
    data[name] = getSheetData(name);
  });
  return data;
}

function generateId() {
  return Utilities.getUuid();
}

// Auto-pad numeric IDs: 1 → "001", 10 → "010", "AB1" stays "AB1"
function padId(val) {
  const s = String(val).trim();
  if (/^\d+$/.test(s)) {
    return s.padStart(3, '0');
  }
  return s;
}

function getTodayStr() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function findRowIndex(sheet, conditionFn) {
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const obj = {};
    headers.forEach((h, idx) => {
      let val = row[idx];
      // Convert Date objects to yyyy-MM-dd strings
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
      }
      // Auto-pad ID fields (same as getSheetData)
      if (ID_FIELDS.indexOf(h) !== -1) {
        val = padId(val);
      }
      obj[h] = val;
    });
    if (conditionFn(obj)) return i + 1; // 1-based index for Google Sheets
  }
  return -1;
}

// --- Implementations ---
function themKho(ten_kho) {
  const sheet = getSheetSafe('kho');
  if (findRowIndex(sheet, r => String(r.ten_kho) == String(ten_kho)) !== -1) throw new Error("Kho đã tồn tại");
  sheet.appendRow([generateId(), ten_kho]);
}

function suaKho(id, ten_kho) {
  const sheet = getSheetSafe('kho');
  const index = findRowIndex(sheet, r => String(r.id) == String(id));
  if (index === -1) throw new Error("Không tìm thấy kho");
  sheet.getRange(index, 2).setValue(ten_kho);
}

function xoaKho(id) {
  const sheet = getSheetSafe('kho');
  const index = findRowIndex(sheet, r => String(r.id) == String(id));
  if (index === -1) throw new Error("Không tìm thấy kho");
  sheet.deleteRow(index);
}

// Đảm bảo sheet muc_in cũ (tạo trước khi có cột loai_muc) cũng có header cột 5.
function ensureLoaiMucHeader_(sheet) {
  if (sheet.getRange(1, 5).getValue() !== 'loai_muc') sheet.getRange(1, 5).setValue('loai_muc');
}

function themMucIn(id_muc_in, kho, ghi_chu, loai_muc) {
  id_muc_in = padId(id_muc_in);
  const sheet = getSheetSafe('muc_in');
  if (findRowIndex(sheet, r => String(r.id_muc_in) == String(id_muc_in)) !== -1) throw new Error("Mã mực in " + id_muc_in + " đã tồn tại");
  ensureLoaiMucHeader_(sheet);
  sheet.appendRow([id_muc_in, kho, 0, ghi_chu || "", loai_muc || "6230"]);
}

function capNhatMucIn(old_id, old_kho, new_kho, ghi_chu, loai_muc) {
  old_id = padId(old_id);
  const sheet = getSheetSafe('muc_in');
  const index = findRowIndex(sheet, r => String(r.id_muc_in) == String(old_id) && String(r.kho) == String(old_kho));
  if (index === -1) throw new Error("Không tìm thấy mực in");

  ensureLoaiMucHeader_(sheet);
  sheet.getRange(index, 2).setValue(new_kho);
  sheet.getRange(index, 4).setValue(ghi_chu || "");
  sheet.getRange(index, 5).setValue(loai_muc || "");
  
  // Update in sua_muc_in
  const sheetSua = getSheetSafe('sua_muc_in');
  const dataSua = sheetSua.getDataRange().getValues();
  const headers = dataSua[0];
  for (let i = 1; i < dataSua.length; i++) {
    if (String(dataSua[i][0]) == String(old_id) && String(dataSua[i][1]) == String(old_kho)) {
      sheetSua.getRange(i + 1, 2).setValue(new_kho);
    }
  }
}

function trangThaiMucIn(id_muc_in, kho, current_status) {
  id_muc_in = padId(id_muc_in);
  const sheet = getSheetSafe('muc_in');
  const index = findRowIndex(sheet, r => String(r.id_muc_in) == String(id_muc_in) && String(r.kho) == String(kho));
  if (index === -1) throw new Error("Không tìm thấy mực in");
  const newStatus = current_status == 0 ? 1 : 0;
  sheet.getRange(index, 3).setValue(newStatus);
}

function xoaMucIn(id_muc_in, kho) {
  id_muc_in = padId(id_muc_in);
  const sheet = getSheetSafe('muc_in');
  const index = findRowIndex(sheet, r => String(r.id_muc_in) == String(id_muc_in) && String(r.kho) == String(kho));
  if (index !== -1) sheet.deleteRow(index);
}

// May In
function themMayIn(id_may_in, kho, ghi_chu) {
  id_may_in = padId(id_may_in);
  const sheet = getSheetSafe('may_in');
  if (findRowIndex(sheet, r => String(r.id_may_in) == String(id_may_in)) !== -1) throw new Error("Mã máy in " + id_may_in + " đã tồn tại");
  sheet.appendRow([id_may_in, kho, 0, ghi_chu || ""]);
}

function capNhatMayIn(old_id, old_kho, new_kho, ghi_chu) {
  old_id = padId(old_id);
  const sheet = getSheetSafe('may_in');
  const index = findRowIndex(sheet, r => String(r.id_may_in) == String(old_id) && String(r.kho) == String(old_kho));
  if (index === -1) throw new Error("Không tìm thấy máy in");
  sheet.getRange(index, 2).setValue(new_kho);
  sheet.getRange(index, 4).setValue(ghi_chu || "");
  
  // Update in sua_may_in
  const sheetSua = getSheetSafe('sua_may_in');
  const dataSua = sheetSua.getDataRange().getValues();
  for (let i = 1; i < dataSua.length; i++) {
    if (String(dataSua[i][0]) == String(old_id) && String(dataSua[i][1]) == String(old_kho)) {
      sheetSua.getRange(i + 1, 2).setValue(new_kho);
    }
  }
}

function trangThaiMayIn(id_may_in, kho, current_status) {
  id_may_in = padId(id_may_in);
  const sheet = getSheetSafe('may_in');
  const index = findRowIndex(sheet, r => String(r.id_may_in) == String(id_may_in) && String(r.kho) == String(kho));
  if (index !== -1) sheet.getRange(index, 3).setValue(current_status == 0 ? 1 : 0);
}

function xoaMayIn(id_may_in, kho) {
  id_may_in = padId(id_may_in);
  const sheet = getSheetSafe('may_in');
  const index = findRowIndex(sheet, r => String(r.id_may_in) == String(id_may_in) && String(r.kho) == String(kho));
  if (index !== -1) sheet.deleteRow(index);
}

// Operations on date
function themMayInSua(id_may_in_sua, kho) {
  id_may_in_sua = padId(id_may_in_sua);
  const sheet = getSheetSafe('sua_may_in');
  const today = getTodayStr();
  if (findRowIndex(sheet, r => String(r.id_may_in_sua) == String(id_may_in_sua) && String(r.kho) == String(kho) && getDateStr(r.ngay_bao_hong) === today) !== -1) throw new Error("Đã báo hôm nay");
  sheet.appendRow([id_may_in_sua, kho, today, "", "", "", ""]);
}

function xoaMayInBaoSua(id_may_in_sua, kho) {
  id_may_in_sua = padId(id_may_in_sua);
  const sheet = getSheetSafe('sua_may_in');
  const today = getTodayStr();
  const index = findRowIndex(sheet, r => String(r.id_may_in_sua) == String(id_may_in_sua) && String(r.kho) == String(kho) && getDateStr(r.ngay_bao_hong) === today);
  if (index !== -1) sheet.deleteRow(index);
}

function baoHongMayIn(id, kho, thay_bao_lua, thay_rulo, bao_tri, ghi_chu) {
  id = padId(id);
  const sheet = getSheetSafe('sua_may_in');
  const today = getTodayStr();
  const index = findRowIndex(sheet, r => String(r.id_may_in_sua) == String(id) && String(r.kho) == String(kho) && getDateStr(r.ngay_bao_hong) === today);
  if (index !== -1) {
    sheet.getRange(index, 4).setValue(thay_bao_lua ? today : "");
    sheet.getRange(index, 5).setValue(thay_rulo ? today : "");
    sheet.getRange(index, 6).setValue(bao_tri ? today : "");
    sheet.getRange(index, 7).setValue(ghi_chu || "");
  }
}

function themMucBom(id_muc_in_sua, kho) {
  id_muc_in_sua = padId(id_muc_in_sua);
  const sheet = getSheetSafe('sua_muc_in');
  const today = getTodayStr();
  if (findRowIndex(sheet, r => String(r.id_muc_in_sua) == String(id_muc_in_sua) && String(r.kho) == String(kho) && getDateStr(r.ngay_bom_muc) === today) !== -1) throw new Error("Đã báo hôm nay");
  sheet.appendRow([id_muc_in_sua, kho, today, 0, "", ""]);
}

function conMuc(id_muc_in_sua, kho, current_status) {
  id_muc_in_sua = padId(id_muc_in_sua);
  const sheet = getSheetSafe('sua_muc_in');
  const today = getTodayStr();
  const index = findRowIndex(sheet, r => String(r.id_muc_in_sua) == String(id_muc_in_sua) && String(r.kho) == String(kho) && getDateStr(r.ngay_bom_muc) === today);
  if (index !== -1) {
    sheet.getRange(index, 4).setValue(current_status == 0 ? 1 : 0);
  }
}

function xoaMucInBaoBom(id, kho) {
  id = padId(id);
  const sheet = getSheetSafe('sua_muc_in');
  const today = getTodayStr();
  const index = findRowIndex(sheet, r => String(r.id_muc_in_sua) == String(id) && String(r.kho) == String(kho) && getDateStr(r.ngay_bom_muc) === today);
  if (index !== -1) sheet.deleteRow(index);
}

function baoHongMucIn(id, kho, thay_drum, ghi_chu) {
  id = padId(id);
  const sheet = getSheetSafe('sua_muc_in');
  const today = getTodayStr();
  const index = findRowIndex(sheet, r => String(r.id_muc_in_sua) == String(id) && String(r.kho) == String(kho) && getDateStr(r.ngay_bom_muc) === today);
  if (index !== -1) {
    sheet.getRange(index, 5).setValue(thay_drum ? today : "");
    sheet.getRange(index, 6).setValue(ghi_chu || "");
  }
}

function getDateStr(dateObj) {
  if (!dateObj) return "";
  if (typeof dateObj === 'string') {
    if (dateObj.includes('T')) return dateObj.split('T')[0];
    return dateObj;
  }
  return Utilities.formatDate(new Date(dateObj), Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function themSoLuongMuc(so_luong) {
  const sheet = getSheetSafe('bao_cao');
  const today = getTodayStr();
  if (findRowIndex(sheet, r => getDateStr(r.ngay) === today) !== -1) throw new Error("Đã thêm số lượng mực");
  sheet.appendRow([today, so_luong]);
}

function capNhatSoLuongMuc(so_luong) {
  const sheet = getSheetSafe('bao_cao');
  const today = getTodayStr();
  const index = findRowIndex(sheet, r => getDateStr(r.ngay) === today);
  if (index !== -1) sheet.getRange(index, 2).setValue(so_luong);
}

function xoaDuLieu() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ['sua_may_in', 'sua_muc_in', 'bao_cao'].forEach(name => {
    const sheet = ss.getSheetByName(name);
    if (sheet && sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
    }
  });
}

function chuyenMucIn(id_cu, kho_cu, id_moi, kho_moi) {
  const sheetSua = getSheetSafe('sua_muc_in');
  const data = sheetSua.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0] == id_cu && row[1] == kho_cu) {
      sheetSua.getRange(i + 1, 1).setValue(id_moi);
      sheetSua.getRange(i + 1, 2).setValue(kho_moi);
    } else if (row[0] == id_moi && row[1] == kho_moi) {
      sheetSua.getRange(i + 1, 1).setValue(id_cu);
      sheetSua.getRange(i + 1, 2).setValue(kho_cu);
    }
  }
}
