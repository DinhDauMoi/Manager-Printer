# PrintManager - System Map

## Tổng quan
Ứng dụng web quản lý máy in & mực in, sử dụng Google Sheets làm backend thông qua Google Apps Script.

## Kiến trúc
```
Frontend (HTML/CSS/JS) → Google Apps Script API → Google Sheets (Database)
```

### Files
| File | Vai trò |
|------|---------|
| `index.html` | Giao diện chính - Login screen + App container với sidebar navigation |
| `style.css` | Styling - Glassmorphism dark theme, responsive |
| `script.js` | Logic frontend - Auth, CRUD, API calls, rendering |
| `apps_script_code.js` | Backend - Google Apps Script xử lý dữ liệu trên Sheets |

## Chức năng Đăng nhập (Authentication)

### Flow
```
User mở trang → checkAuth() kiểm tra localStorage
  ├── Đã đăng nhập → Hiện app-container, gọi loadData()
  └── Chưa đăng nhập → Hiện login-container (form mật khẩu)
       └── User nhập mật khẩu → handleLogin()
            ├── Đúng → localStorage.setItem('printManagerAuth', 'true') → checkAuth()
            └── Sai → alert('Mật khẩu không đúng!')
```

### Chi tiết kỹ thuật

#### 1. HTML (index.html, dòng 12-28)
- **Login container** (`#login-container`): Form đăng nhập với:
  - Logo icon (fa-solid fa-print)
  - Tiêu đề "PrintManager"
  - Input mật khẩu (`#login-password`, type="password")
  - Nút "Đăng nhập" (submit form)
  - Form submit gọi `handleLogin()`

#### 2. CSS (style.css, dòng 17-50)
- `.login-container`: Full viewport, centered, gradient background
- `.login-box`: Glassmorphism card (blur, border, shadow, animation fadeIn)
- `.login-header`: Centered text styling

#### 3. JavaScript (script.js, dòng 161-190)

**`checkAuth()`** (dòng 162-172):
- Kiểm tra `localStorage.getItem('printManagerAuth') === 'true'`
- Nếu đã auth → ẩn login, hiện app, gọi `loadData(true)`
- Nếu chưa auth → hiện login, ẩn app

**`handleLogin()`** (dòng 174-182):
- Lấy giá trị từ `#login-password`
- Kiểm tra mật khẩu: `'220102171102'` hoặc `'admin'`
- Đúng → lưu `printManagerAuth = 'true'` vào localStorage → gọi `checkAuth()`
- Sai → `alert('Mật khẩu không đúng!')`

**`handleLogout()`** (dòng 184-187):
- Xóa `printManagerAuth` khỏi localStorage
- Gọi `checkAuth()` để quay về login

**Khởi tạo** (dòng 190):
- `checkAuth()` được gọi khi trang load

#### 4. Backend Password (apps_script_code.js, dòng 73-78)
- Action `xoa_du_lieu` (xóa dữ liệu báo cáo) yêu cầu mật khẩu `'220102171102'`
- Xác thực phía server trong `doPost()`

### Lưu ý bảo mật
- ⚠️ Mật khẩu hardcode trong source code client-side
- ⚠️ Auth chỉ dùng localStorage, không có token/session phía server
- ⚠️ API endpoint không có authentication - ai có URL đều gọi được
- Phù hợp cho internal tool, KHÔNG phù hợp cho public-facing app

## Các module chính

### Navigation (5 views)
1. **Dashboard** (`#dashboard`) - Trang chủ: thống kê hôm nay
2. **Mực in** (`#muc-in`) - CRUD mực in
3. **Máy in** (`#may-in`) - CRUD máy in
4. **Kho** (`#kho`) - CRUD kho
5. **Báo cáo** (`#bao-cao`) - Thống kê theo ngày

### API Communication
- `apiCall(action, payload, showSpinner)` - Gọi API chính
- `apiCallBackground(action, payload, msg)` - Gọi API không chờ (optimistic UI)
- API URL: Google Apps Script Web App endpoint
