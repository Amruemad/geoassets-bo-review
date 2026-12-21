# GeoAssets user guide (Release 2.0.0)

> **Release 2.0.0 update:** Locations are now accepted anywhere inside **Saudi Arabia** (bundled Kingdom boundary). There are two roles (**System Administrator** and **Viewer**), **Dashboard** is open to both roles, each asset supports **1 photo up to 5 MB**, the nearby warning is fixed at **10 m**, dates are **Gregorian only** (`DD/MM/YYYY`), and CSV import, change history, deleted-assets/restore, and geofencing have been removed.

**Status:** updated for 2.0.0 (TASK-034-T11). **Arabic version:** [user-guide-ar.md](user-guide-ar.md). **Install and run:** [install-guide.md](install-guide.md).

---

## 1. What GeoAssets does

GeoAssets records geographic assets, such as street lights, trees and guide signs, and shows them on a map. The system gives each asset a number that it creates itself, for example `GA-000123`. The number cannot be changed. Each asset has a category, a status, a location and one photo.

- The app accepts locations **inside the Kingdom of Saudi Arabia** only.
- Arabic is the default language. You can switch to English at any time.
- Dates are shown in the **Gregorian** calendar (`DD/MM/YYYY`, Riyadh time), with Arabic-Indic digits in Arabic mode.

### Roles and what each can do

| Role | What it can do |
|---|---|
| **System Administrator** | Everything: add, edit and delete assets; manage categories; view the dashboard; manage users and reset passwords. |
| **Viewer** | View assets, search, use the map, and view the dashboard. Cannot add, edit or delete assets or manage users/categories. |

Buttons that your role cannot use are not shown. If an administrator's password is reset using the server recovery command, the user is prompted to choose a new password before continuing.

---

## 2. Log in, language, theme and log out

### Log in

1. Open the app address.
2. Type your **Username** and **Password**. To see the password, press **Show password**.
3. Press **Log in**. After you log in, the **Map** opens.

- If the details are wrong, you see: "Incorrect username or password."
- After five failed attempts, that username is locked for 15 minutes: "Too many failed attempts. Try again in 15 minutes."
- Forgot your password? Ask your System Administrator to reset it.
- A session ends 8 hours after you log in, or after 60 minutes without activity. Then you see: "Your session has ended. Log in to continue." A form you had not saved keeps what you typed when you log in again.

### Language

At the top of the page, choose **English** or **العربية**. Your choice is saved to your account and used the next time you log in on any device.

### Theme

From the **Account** button at the top, choose **Theme**: **System** (follows the device setting), **Light** or **Dark**. This choice is saved on the device you are using only.

![Account menu](../05-testing/evidence/p04/task-010/02-account-menu-en-1366-light.png)

### Log out

From the **Account** button, choose **Log out**.

---

## 3. Map

The **Map** opens after you log in. It is the main screen.

### Find an asset

Type an asset number or name in **Search number or name**.

### Filters

1. Press the filter button at the end of the search box. The **Filters** panel opens on the map; the button shows how many filters are on.
2. Choose one or more statuses (**Good condition**, **Needs maintenance**, **Out of service**; **All** clears them), then the **Category**, the **District**, the **Municipality** and a date range (**From** and **To**, **dd/mm/yyyy**). The map and the count of assets change as you choose.
3. To remove all choices, press **Clear filters**. Press the filter button again, the close button or Esc to hide the panel.

On the **Assets** list the status buttons above the list work the same way: press several to see those statuses together, press one again to remove it, and press **All** to clear them.

The filters are the same on the map and in the asset list. If you change them in one, they change in the other.

![Filters on the map](../04-implementation/evidence/task-022/map-filters-en-1366-light.png)

### Boundary layers

Press **Boundary layers**, then turn on any of: **Provinces**, **Municipalities**, **Sub-municipalities** or **Districts**. All switches are off when you open the panel. If the boundaries are not available, you see: "District and municipality boundaries are not available."

### Legend

Press **Legend**:

- **Asset**: the icon shows the category, and the shape shows the status.
- **Group of assets**: the number is the count, and the ring shows the split between statuses.

![Legend](../05-testing/evidence/p04/task-012/06-map-legend-en-1366-light.png)

### Open an asset from the map

Press an asset marker. Groups of assets are shown only when the map is zoomed out further than 1:50,000; pressing a group lists all its assets in the popup, and pressing a name opens that asset (**Back to the list** returns). Markers on top of each other are listed the same way. A popup opens on the asset with its photo, number, name, status, category, district, municipality, registration date, coordinates and last edit. Press **View details**, **Edit** (if your role allows it) or **Zoom to asset**. On a phone the same information opens at the bottom of the screen.

The map controls are **Zoom in**, **Zoom out** and **My location** (moves the map to your current position).

![Asset popup](../04-implementation/evidence/task-022/map-popup-en-1366-light.png)

---

## 4. Add and edit an asset

### Add an asset

1. Press **Add asset** on the map or in the **Assets** list.
2. **Set the location.** In the **Location** section, press **Set location on map**.
   - Move the map under the pin, or tap a point to put the pin there.
   - Or press **Use my current location** to move the pin to your position. The accuracy appears as "Accuracy ±{m} m".
   - **Data Entry user with districts:** your districts are outlined in white on the map with their names, and a new asset opens on them, so you can place it inside your area.
   - Press **Use this location**. **Latitude** and **Longitude** appear, and you can type them in decimal degrees instead.
3. **Fill in the details:**
   - **Asset name**: required, 1 to 150 characters.
   - **Category**: choose from the list ("Choose a category").
   - **Status**: one of the three statuses.
   - **Notes**: optional ("Optional"), up to 1,000 characters.
4. **Add photos** under **Asset photos**, with **Add photo**: 1 to 3 photos, JPG or PNG, up to 10 MB each.
5. Press **Save**.

![Add asset form](../05-testing/evidence/p04/task-012/05-form-empty-en-1366-light.png)

**If the asset is near another asset of the same category** (the default distance is 10 m, and it can differ per category), the dialog **A nearby asset has the same category** opens. It lists the nearby assets with their distance in metres.

- **Save anyway** saves the asset.
- **Cancel** returns you to the form without saving, so you can change the location or the category.

![Nearby warning](../05-testing/evidence/p04/task-012/05-form-nearby-en-1366-light.png)

**If you leave the form with unsaved changes**, the dialog **Discard your changes?** opens. Press **Discard** to leave, or **Keep editing** to stay.

Other save messages are listed in section 8.

### Edit an asset

1. Open the asset and press **Edit**.
2. Change what you need, then press **Save**. The nearby check runs again only if the location or the category changed.
3. If someone else changed the asset first, you see: "Someone else changed this asset. Reload the page and try again." Press **Reload**, then edit again.
4. **Data Entry user with districts:** if the asset is outside your districts, the **Edit** button is not shown, and you see: "This asset is outside your assigned districts, so you can view it but not edit it." You also cannot move an asset into a location outside your districts.

---

## 5. Asset list, search, details, delete and restore, history

### Asset list

- Open **Assets**. The list shows the number of results and the range of the current page. Use **Previous** and **Next** to move between pages.
- Search and filters work the same as on the map.
- If no asset matches, you see: "No assets found."

![Asset list](../05-testing/evidence/p04/task-011/list-EN-1366-light.png)

### Asset details

Open an asset to see **Asset details**: **Asset number**, **Asset name**, **Category**, **Status**, **Location** with **Coordinates**, **Asset photos**, **Registration date**, **Created by**, **Last edited by**, **Last edited on** and **Notes**.

- **Edit**: shown to every role that can edit.
- **Change history** and **Delete**: System Administrator only.

![Asset details](../05-testing/evidence/p04/task-011/details-EN-1366-light.png)

### Delete an asset (System Administrator)

1. In the asset details, press **Delete**.
2. In the dialog **Delete this asset?**, press **Delete** to confirm, or **Cancel**.
3. You see "Asset deleted." The asset disappears from the lists, the map, search and the dashboard. Its record is kept.

![Delete dialog](../05-testing/evidence/p04/task-011/details-delete-EN-1366-light.png)

### Deleted assets and restore (System Administrator)

1. Open **Deleted assets**. Each asset there shows the label **Deleted**, and who deleted it and when.
2. Press **Restore**, then **Restore** in the dialog **Restore this asset?**.
3. You see "Asset restored." The asset returns with its number, status and photos.

You can also restore an asset from its details page after it is deleted. If there are no deleted assets, you see: "No deleted assets."

![Deleted assets](../05-testing/evidence/p04/task-011/deleted-EN-1366-light.png)

### Change history (System Administrator)

From the asset details, press **Change history**. Each line shows who did what and when:

- **Created**, **Edited**, **Deleted**, **Restored**
- **Photo added**, **Photo removed**
- a confirmed nearby warning, with the numbers of the nearby assets

For an edit, **Before** and **After** show the old and the new value of each field that changed.

![Change history](../05-testing/evidence/p04/task-011/history-edits-EN-1366-light.png)

---

## 6. Import from CSV

Available to the System Administrator and the Data Entry user. Limits: 10,000 rows and 10 MB for the CSV file; 500 MB in total for the photos and the CSV in one import. The steps shown on the page are **Upload**, **Check** and **Report**.

### 1. Prepare the file

1. Press **Download Excel template**. Fill in the **Assets** sheet. The **Instructions** sheet explains each column. The sample rows can be deleted.
2. Required columns: `name`, `category`, `status`, `latitude` and `longitude`. The columns `notes` and `photo_1` to `photo_3` are optional.
3. Save the sheet as CSV: choose "CSV UTF-8 (Comma delimited)" or the plain "CSV (Comma delimited)". Both keep Arabic text. A file separated by semicolons is refused.

### 2. Choose the files

1. Press **Choose CSV file**.
2. If the file names photos, press **Choose photos or a ZIP file**. You can upload the photos as separate files or as one ZIP file. The photos are matched with the names in columns `photo_1` to `photo_3`.
3. The **Total upload size** shows the size of the upload against the 500 MB limit.

![Import: start](../05-testing/evidence/p04/task-014a/09-import-start-en-1366-light-smoke_de.png)

### 3. Import and read the report

1. Press **Import**. Keep the page open until the report appears. You see "Import in progress…" and the progress, for example "{done} of {total} rows".
2. In **Import report**, each row has a result:
   - **Saved**
   - **Saved – nearby** with the numbers of the nearby assets
   - **Duplicate of** the existing asset number. The row is not saved.
   - **Rejected**, with the reason
   - **No photo**, for a row with no photo names
3. Press **Download report**, **View assets** or **Import another file**.

![Import report](../05-testing/evidence/p04/task-014a/09-import-report-en-1366-light-smoke_de.png)

### Important rules

- A row that matches an existing asset (same category, same location and same name) is skipped and reported as a duplicate. Status and notes are not compared.
- A row that matches an earlier row in the same file is a duplicate too.
- A row near an asset of the same category is saved and marked as nearby.
- A location outside the Eastern Province is rejected. A Data Entry user with districts can only import rows inside those districts.
- A named photo that was not uploaded, is not JPG or PNG, or is larger than 10 MB, causes its row to be rejected.
- A row with no photo names is saved with no photo.

---

## 7. Administration (System Administrator)

### Users

1. Open **Users**, then press **Add user**.
2. Enter the **Username** (3 to 30 characters: English letters, digits, `.` or `_`; upper and lower case are treated the same), the **Full name**, the **Password** (at least 8 characters, with a letter and a digit) and the **Role**.
3. **Geofencing** is available for Data Entry users only. Turn on **Limit this user to chosen districts**, then choose one or more **Assigned districts**. Use **Search districts** to find one. At least one district is required. The option cannot be turned on for a System Administrator or a Viewer: you see "Geofencing applies to Data Entry users only". If the role is changed away from Data Entry, geofencing is turned off and the districts are cleared.
4. Press **Save**. The full name and the username cannot be changed after the user is created.

Other actions on a user:

- **Reset password**: the user's open sessions end, and the user logs in with the new password.
- **Deactivate**: the user cannot log in, and the name stays in the change history. **Reactivate** restores access later. Users cannot be deleted.
- The last active System Administrator cannot change role or be deactivated.

![Users](../05-testing/evidence/p04/task-010/10-users-en-1366-light.png)

![User form with geofencing](../05-testing/evidence/p04/task-010/10-user-form-geofence-en-1366-light.png)

### Categories (System Administrator and Data Entry user)

1. Open **Categories**, then press **Add category**.
2. Enter the **Arabic name** and the **English name** (both are required), and the **Nearby-check distance (m)**: a whole number from 1 to 100 metres.
3. A change of distance applies to future saves only. Saved assets are not checked again.
4. A category used by any asset, including a deleted one, cannot be deleted. A category that no asset uses can be deleted after you confirm.

![Categories](../05-testing/evidence/p04/task-010/07-categories-en-1366-light.png)

### Dashboard

Open **Dashboard**. It shows:

- Tiles: **Total assets**, each status with its share of the total, and the assets added in the last 30 days.
- A donut chart of the assets by status, a map of the assets coloured by status (**Open map**), the assets by category, the top municipalities, **Registrations per month** for the last 12 months (press a month to list its assets) and **Recent assets**.

To see the dashboard for part of the region, pick a municipality from **Municipality** at the top; pick more to add them. Every figure and the map then count only the assets inside the chosen municipalities. Remove one with its **×**, or all with **Clear filters**.

Press a tile, a slice of the donut, a bar or **View** to open the asset list with that filter already set (and the chosen municipalities). Press a recent asset to open it.

![Dashboard](../04-implementation/evidence/task-022/dash-en-1366-light.png)

---

## 8. Common messages and what to do

| Message | What to do |
|---|---|
| "Incorrect username or password." | Check the username and password, then try again. |
| "Too many failed attempts. Try again in 15 minutes." | Wait 15 minutes, then try again. |
| "Your session has ended. Log in to continue." | Log in again. What you typed in a form is kept. |
| "You don't have permission to do this." | Your role cannot do this. Ask the System Administrator. |
| "The location is outside the Eastern Province." | Choose a location inside the Eastern Province. |
| "You can only work inside your assigned districts: {districts}." | Work only inside the districts named. Your district names replace {districts}. |
| "An asset of the same category is nearby. Save anyway?" | If the asset is different, press **Save anyway**. Otherwise press **Cancel** and change the location or the category. |
| "Someone else changed this asset. Reload the page and try again." | Press **Reload**, then edit again. |
| "Couldn’t save. Check your connection and try again; your entries are kept." | Check the connection, then press **Save** again. |
| "Couldn’t get your location. Set the location on the map." | Set the location on the map by hand. |
| "Location access is off. Set the location on the map." | Allow location access in the browser, or set the location by hand. |
| "Add at least one photo." | Add at least one photo. |
| "Maximum 3 photos." | Remove a photo before you add another. |
| "The photo must be a JPG or PNG image." | Use a JPG or PNG photo. |
| "The photo is larger than 10 MB." | Choose a smaller photo, or reduce its size before you upload it. |
| "The upload did not finish. Nothing was saved. Try again." | Try the upload again. |
| "This category is used by {count} assets and can't be deleted." | Do not delete it. You can change its name or distance. |
| "The last active System Administrator can't change role or be deactivated." | Make another user an active System Administrator first. |
| "District and municipality boundaries are not available." | Saving may be blocked for now. Tell the System Administrator. |
| "Not found." / "Asset not found." | The link or the asset is no longer available. Go back to the list. |
| "An unexpected error occurred. Try again." | Try again. If it keeps happening, tell the System Administrator. |
| "The data couldn’t load. Check your connection and try again." | Check the connection, then press **Try again**. |

If you see a message that is not listed here, send its exact text to the System Administrator.
