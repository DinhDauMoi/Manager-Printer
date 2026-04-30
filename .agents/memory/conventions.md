# Coding Conventions - PrintManager

## Frontend
- **Framework**: Vanilla HTML/CSS/JS (no framework)
- **Font**: Inter (Google Fonts)
- **Theme**: Dark glassmorphism (CSS custom properties in :root)
- **Icons**: Font Awesome 6.4.0
- **API pattern**: `apiCall()` for sync, `apiCallBackground()` for optimistic UI
- **Rendering**: Manual DOM manipulation with innerHTML
- **Notifications**: Custom toast system (`showToast()`)
- **State**: Single `appData` object holds all data from server

## Backend (Google Apps Script)
- **Database**: Google Sheets with 6 sheets (kho, muc_in, may_in, sua_muc_in, sua_may_in, bao_cao)
- **API**: Single `doPost()` endpoint, action-based routing
- **Date format**: yyyy-MM-dd strings
- **ID padding**: Numeric IDs padded to 3 digits

## Naming
- Vietnamese names for domain entities (kho, muc_in, may_in, etc.)
- camelCase for JS functions
- kebab-case for CSS classes and HTML IDs
