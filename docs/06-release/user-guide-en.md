# GeoAssets user guide (Release 2.0.0)

**Arabic version:** [user-guide-ar.md](user-guide-ar.md) · **Install and operations:** [install-guide.md](install-guide.md)

---

## 1. What GeoAssets does

GeoAssets records geographic assets — such as street lights, trees, and guide signs — and displays them on an interactive map. Each asset receives a system-generated number such as `GA-000123` that cannot be changed. Every asset has a name, category, status, location, optional notes, and one photo.

- Locations are accepted anywhere inside the **Kingdom of Saudi Arabia** using a bundled national boundary (`msg.outside_saudi` refuses points outside the Kingdom). No internet connection is needed for boundary checks.
- Arabic (RTL) is the default language; you can switch to English (LTR) at any time.
- In Arabic mode, numbers use Arabic-Indic digits (`٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩`).
- All dates use the **Gregorian calendar** (`DD/MM/YYYY`, `Asia/Riyadh` time).

### Roles and permissions

| Role | What the role can do |
|---|---|
| **System Administrator** (`admin`) | Full access: browse, search, view the map and dashboard; add, edit, and delete assets; manage categories; manage users and reset passwords. |
| **Viewer** (`viewer`) | Read-only access: browse, search, view the map, open asset details, and view the dashboard. Cannot add, edit, or delete assets or manage categories or users. |

All permissions are enforced on the server. Actions your role cannot perform are hidden from the navigation and pages.

---

## 2. Sign in, language, theme, and sign out

![Login screen (English, desktop)](../02-product-design/screenshots-v2/01-login-en-1366-light.png)

### Sign in

1. Open the GeoAssets HTTPS address.
2. Enter your **Username** and **Password** (use **Show password** if needed).
3. Select **Log in**. After signing in, the **Map** opens.

- Wrong username or password shows: `"Incorrect username or password."` (`msg.login_failed`).
- After five failed attempts, the username is locked for 15 minutes (`msg.account_locked`).
- Deactivated accounts cannot sign in.
- Sessions expire after 8 hours total or 60 minutes of inactivity. If your session expires while editing, sign in again and your unsaved form values are kept.
- If an administrator reset your password from the recovery command, you will be prompted to set a new password before opening any other page.

### Language and theme

- Use the language switch (`العربية` / `English`) at the top to save your preferred language to your account across devices.
- Open the **Account** menu to choose a theme: **System**, **Light**, or **Dark** (saved on the current device).

### Sign out

Open **Account** and select **Log out**. Signing out invalidates your session on the server immediately.

![Navigation and home screen](../02-product-design/screenshots-v2/02-home-navigation-en-1366-light.png)

---

## 3. Map

The **Map** is the main screen after sign-in. It opens on the **Kingdom-wide view** (`[45.0, 24.0]`, zoom `5`) over the Esri hybrid satellite basemap.

![Map screen](../02-product-design/screenshots-v2/06-map-en-1366-light.png)

- Markers are coloured and shaped by status: **Good condition**, **Needs maintenance**, or **Out of service**.
- At wider zooms, nearby markers group into clusters showing the count and status mix. Zooming past `1:50,000` shows individual markers. Clicking a cluster lists the assets inside it.
- Open the **Filters** panel to search by asset number or name (Arabic spelling variants and Arabic-Indic digits are normalized), pick one or more **Status** chips together (multi-select OR), filter by **Category**, or filter by **Registration date** (`From`, `To`, or a single bound).
- Select any asset marker to open its popup (bottom sheet on phones) showing its photo, number, name, status, category, Gregorian registration date, coordinates, and actions: **View details**, **Edit** (administrators only), and **Zoom to asset**.

---

## 4. Asset list and details

![Asset list](../02-product-design/screenshots-v2/03-asset-list-en-1366-light.png)

- Browse all active assets with paging.
- Search by asset number or Arabic/English name.
- Filter using **multi-select Status chips** (pick any combination of Good, Needs maintenance, Out of service), **Category**, and **Registration date** (`From` and/or `To`).
- Select an asset to open **Asset details**, showing its full photo (fitted without cropping), system number, name, category, status, Gregorian registration date (`DD/MM/YYYY`), last-updated date, coordinates, and notes. User account names (creator/editor) are not shown on asset views.

![Asset details](../02-product-design/screenshots-v2/04-asset-details-en-1366-light.png)

---

## 5. Add, edit, and delete assets (administrators)

![Asset form](../02-product-design/screenshots-v2/05-asset-form-en-1366-light.png)

### Add an asset

1. Open **Add asset**.
2. Enter **Name** (required, up to **100 characters**).
3. Choose **Category** and **Status** (`Good condition`, `Needs maintenance`, or `Out of service`).
4. Optional **Notes**.
5. Set the **Location** by panning or tapping the map under the fixed centre pin, pressing **Use my location** (GPS on HTTPS phones), or typing **Latitude** and **Longitude**. Points outside Saudi Arabia are refused (`msg.outside_saudi`).
6. Attach **one photo** (JPG or PNG, up to **5 MB**). Larger images are resized automatically to at most 1600 px on the long side.
7. Press **Save**. Each form session carries a unique request ID (`request_id`), so retrying after a weak mobile connection will not create duplicate assets.

### Nearby-asset warning (fixed 10 m)

If another active asset in the **same category** exists within **10 metres**, the server pauses saving and lists up to 5 nearest assets. Review them and either move the pin or choose **Save anyway** to confirm. All permission, validation, boundary, and photo checks run again on confirmation.

### Edit and delete

- On **Asset details**, press **Edit** to change fields, location, or replace the photo. If another administrator saved a newer version while you were editing, saving shows a conflict warning (`msg.edit_conflict`) instead of overwriting their change.
- Press **Delete** on **Asset details** to remove the asset. Soft-deleted assets are hidden from the app and return `404` for all users (there is no deleted-assets screen or restore page in 2.0.0).

---

## 6. Dashboard

The **Dashboard** is available to both **System Administrators** and **Viewers**.

![Dashboard](../02-product-design/screenshots-v2/08-dashboard-en-1366-light.png)

It displays three figures only:
1. **Total** active assets.
2. **Assets by status** (donut chart for Good condition, Needs maintenance, Out of service).
3. **Assets by category** (horizontal bars sorted by count).

Select any status or category item to open the filtered asset list.

---

## 7. Categories (administrators)

![Categories](../02-product-design/screenshots-v2/07-categories-en-1366-light.png)

- Every user can view categories when filtering; only **System Administrators** can add, edit, or delete categories.
- Each category has an **Arabic name** and an **English name**. Names must be unique (Arabic compared after trimming spaces; English compared trimmed and case-insensitively). Duplicate names are refused and never renamed automatically.
- Nearby warning distance is fixed at **10 m** globally and is not configured per category.
- A category that still has assets cannot be deleted until those assets are moved to another category.

---

## 8. Users (administrators)

![Users](../02-product-design/screenshots-v2/10-users-en-1366-light.png)

- Create accounts with **Username** (3–30 chars, case-insensitive unique), **Full name**, **Role** (`System Administrator` or `Viewer`), and **Password** (minimum 8 characters containing letters and digits).
- Change a user's role, reset their password (immediately ends their active sessions), or deactivate/reactivate their account.
- The last active System Administrator cannot be demoted or deactivated.

### No-permission page

If a Viewer opens an administrator-only URL directly, the **No permission** page appears.

![No permission page](../02-product-design/screenshots-v2/13-no-permission-en-1366-light.png)

---

## 9. Recovering the administrator

If the last System Administrator is locked out or forgot their password, an operator with host shell access runs:

```bash
npm run reset-admin -- --username <admin-username> --generate
```

This unlocks the account, revokes active sessions, prints a temporary password once, and requires a password change on the next sign-in. See [install-guide.md §4](install-guide.md) for Docker and Windows instructions.

---

## 10. Troubleshooting

| Message or symptom | What to do |
|---|---|
| `The location is outside the Kingdom of Saudi Arabia.` | Move the pin or correct swapped latitude/longitude coordinates. |
| `Maximum 1 photo.` / `The photo is larger than 5 MB.` | Attach one JPG or PNG photo up to 5 MB. |
| Nearby warning at save | Review the listed asset(s) within 10 m of the same category, or choose **Save anyway**. |
| `You must change your password before continuing.` | Choose a new password to finish administrator recovery. |
| Map tiles do not appear | Check client internet access for Esri basemap tiles. Markers and forms continue to work without tiles. |
| GPS or camera blocked on phone | Ensure the HTTPS root certificate is installed and trusted ([install-guide.md §5](install-guide.md)). |
