# GeoAssets: glossary additions (proposal, TASK-018)

| Field | Value |
|---|---|
| Owner | Business Analyst |
| Status | PROPOSAL for Lead review. `docs/01-business-analysis/glossary.md` (revision 4, APPROVED) is **not edited**. |
| Compared | `app/server/src/core/messages/ar.json` and `en.json` (92 keys each, `msg.*`) against `glossary.md` sections 7 and 8 |
| Result | **63 of the 92 server message keys are not in the glossary.** 29 are in it. 15 of those 29 have different wording in the glossary and in the app (section C). |

The Developer added the keys in TB-032 and TB-033 (`msg.unauthorized`, `msg.user_not_found`, `msg.bad_request`, `msg.method_not_allowed`, `msg.route_not_found`, `msg.server_error`, `msg.geofence_role_invalid`, `msg.category_not_found`, and the `msg.import_*` keys). The texts below are copied from the server files, so the Arabic and English stay in step with the app.

## Revision 7 (release 2.0.0)

New and updated keys introduced in release 2.0.0 (correction release, TASK-034). Obsolete keys for CSV import, change history, deleted assets/restore, geofencing, per-category nearby distance, Hijri dates, and municipality/district filters were removed.

| Key | Arabic (ar.json) | English (en.json) | Used for |
|---|---|---|---|
| `msg.password_change_required` | يجب تغيير كلمة المرور قبل المتابعة. | You must change your password before continuing. | Forced password change gate after `reset-admin` (V2-T9) |
| `auth.change_password_title` | يجب تغيير كلمة المرور | Change password required | Forced password change screen heading (V2-T9) |
| `auth.change_password_body` | تمت إعادة تعيين كلمة المرور. اختر كلمة مرور جديدة للمتابعة. | Your account password was reset. Choose a new password to continue. | Forced password change screen body (V2-T9) |
| `msg.outside_saudi` | الموقع خارج المملكة العربية السعودية. | The location is outside the Kingdom of Saudi Arabia. | Kingdom-wide boundary check (V2-T3, US-011) |
| `msg.photo_max` | الحد الأقصى صورة واحدة. | Maximum 1 photo. | Single-photo limit (V2-T5, US-012) |
| `msg.photo_size` | حجم الصورة أكبر من ٥ ميجابايت. | The photo is larger than 5 MB. | 5 MB photo size limit (V2-T5, US-012) |

---

## Revision 6 (release 1.1.0)

Source: `docs/tasks/inputs/TASK-025-i18n-diff-1.0.0-to-1.1.0.diff` (`app/web/src/i18n/ar.json` and `en.json`, release 1.1.0 against 1.0.0). The texts are copied exactly from the diff. The diff only adds keys: no key was removed or changed in it. (`dash.status_chart`, added and then removed during the build, is not in the diff.) These 18 keys are new in release 1.1.0 and follow the app. Other keys used by the release 1.1.0 user stories were already in the app and the glossary (for example `action.clear_filters`, `filter.all`, `import.no_photo`, `dash.share`, `dash.zero`).

| Key | Arabic (ar.json) | English (en.json) | Used for (CR, story) |
|---|---|---|---|
| `dash.added_30d` | أُضيفت خلال آخر {n} يومًا | Added in the last {n} days | KPI tile, CR-05 (US-032 AC8) |
| `dash.map` | الأصول على الخريطة | Assets on the map | Dashboard map panel title, CR-05 (US-032 AC13) |
| `dash.map_open` | فتح الخريطة | Open map | Dashboard map panel link, CR-05 (US-032 AC13) |
| `dash.monthly` | التسجيلات الشهرية | Registrations per month | Monthly panel title, CR-05 (US-032 AC12) |
| `dash.no_municipalities` | لا توجد أصول داخل حدود البلديات بعد. | No assets fall inside a municipality boundary yet. | Empty top municipalities, CR-05 (US-032 AC11) |
| `dash.no_recent` | لم تُسجَّل أصول بعد. | No assets registered yet. | Empty recent assets, CR-05 (US-032 AC14) |
| `dash.recent` | أحدث الأصول | Recent assets | Recent assets panel title, CR-05 (US-032 AC14) |
| `dash.top_municipalities` | أعلى {n} بلديات | Top {n} municipalities | Municipalities panel title, CR-05 (US-032 AC11) |
| `dash.total` | الإجمالي | Total | KPI tile and donut centre, CR-05 (US-032 AC8, AC9) |
| `login.credit` | الصور © Esri | Imagery © Esri | Login image credit, CR-04 (US-001 AC8, AC10) |
| `login.tagline` | اعرف أين يقع كل أصل. | Know where every asset is. | Login image tagline, CR-04 (US-001 AC8) |
| `map.filters` | عوامل التصفية | Filters | Filter panel title, CR-01 (US-026 AC12) |
| `map.filters_status` | الحالة | Status | Status heading in the filter panel, CR-02 (US-026 AC12) |
| `popup.back_to_list` | العودة إلى القائمة | Back to the list | Back from an asset card to the cluster list, CR-06 (US-025 AC13) |
| `popup.group_title` | {n} أصل في هذا الموقع | {n} assets at this place | Title of the cluster and stacked-marker list, CR-06 (US-024 AC9) |
| `dash.add_municipality` | إضافة بلدية | Add a municipality | First option of the dashboard municipality selector once one is chosen, CR-07 (US-032 AC17, release 1.2.0) |
| `popup.last_edited` | آخر تعديل | Last edited | Last edit line in the asset popup, CR-03 (US-025 AC8) |
| `popup.loading` | جارٍ تحميل التفاصيل… | Loading details… | Popup while details load, CR-03, CR-06 (US-025 AC12) |
| `popup.zoom_to` | التقريب إلى الأصل | Zoom to asset | Popup action, CR-03 (US-025 AC9) |

Glossary rule: the cluster list and the popup use the same words for the same things: "asset" (أصل), "Back to the list" (العودة إلى القائمة). Revision 5 glossary terms are unchanged.

## A. Keys missing from the glossary (63)

Proposed section: 8 (messages) for `msg.*` keys that appear in the app. Keys also used by the web text files are marked "web".

| # | Key | Arabic | English |
|---|---|---|---|
| 1 | msg.unauthorized | انتهت الجلسة أو لم تسجّل الدخول. سجّل الدخول للمتابعة. | Your session has ended or you're not logged in. Log in to continue. |
| 2 | msg.user_not_found | المستخدم غير موجود. | User not found. |
| 3 | msg.bad_request | الطلب غير صالح. | The request is not valid. |
| 4 | msg.method_not_allowed | هذا الإجراء غير مدعوم. | This action is not supported. |
| 5 | msg.route_not_found | العنوان المطلوب غير موجود. | The requested address was not found. |
| 6 | msg.server_error | حدث خطأ غير متوقع. حاول مرة أخرى. | An unexpected error occurred. Try again. |
| 7 | msg.geofence_role_invalid | التقييد الجغرافي متاح لمستخدمي إدخال البيانات فقط | Geofencing applies to Data Entry users only |
| 8 | msg.category_not_found | التصنيف غير موجود. | Category not found. |
| 9 | msg.import_failed | توقف الاستيراد بسبب خطأ. الصفوف المحفوظة قبل الخطأ باقية. | The import stopped because of an error. Rows saved before the error are kept. |
| 10 | msg.import_reason_too_large | حجم ملف CSV أكبر من ١٠ ميجابايت. | The CSV file is larger than 10 MB. |
| 11 | msg.import_reason_upload_too_large | حجم الملفات معًا أكبر من ٥٠٠ ميجابايت. قسّم الاستيراد إلى عدة عمليات. | The files together are larger than 500 MB. Split the upload into several imports. |
| 12 | msg.import_reason_too_many_rows | يحتوي الملف على أكثر من {n} صف. قسّمه إلى عدة ملفات. | The file has more than {n} rows. Split it into several files. |
| 13 | msg.import_reason_no_rows | لا يحتوي الملف على صفوف بيانات. | The file has no data rows. |
| 14 | msg.import_reason_semicolon | الأعمدة مفصولة بفواصل منقوطة. في إكسل اختر «حفظ باسم» ثم «CSV UTF-8 (Comma delimited)» أو «CSV (Comma delimited)». | The columns are separated by semicolons. In Excel, choose Save As, then "CSV UTF-8 (Comma delimited)" or "CSV (Comma delimited)". |
| 15 | msg.import_reason_missing_column | العمود «{column}» غير موجود في الصف الأول. | The column "{column}" is missing from the first row. |
| 16 | msg.import_reason_unreadable | تعذّرت قراءة الملف بصيغة CSV. تحقق من علامات الاقتباس. | The file can't be read as CSV. Check the quotation marks. |
| 17 | msg.import_reason_no_csv | اختر ملف CSV للاستيراد. | Choose the CSV file to import. |
| 18 | msg.import_reason_zip_invalid | ملف ZIP «{file}» تالف أو تعذّرت قراءته. | The ZIP file "{file}" is damaged or can't be read. |
| 19 | msg.import_name_required | الاسم مطلوب. | The name is required. |
| 20 | msg.import_name_too_long | الاسم أطول من {n} حرفًا. | The name is longer than {n} characters. |
| 21 | msg.import_notes_too_long | الملاحظات أطول من {n} حرفًا. | The notes are longer than {n} characters. |
| 22 | msg.import_category_required | التصنيف مطلوب. | The category is required. |
| 23 | msg.import_unknown_category | التصنيف غير موجود. | The category does not exist. |
| 24 | msg.import_status_required | الحالة مطلوبة. | The status is required. |
| 25 | msg.import_unknown_status | الحالة ليست من الحالات الثلاث. | The status is not one of the three statuses. |
| 26 | msg.import_location_required | خط العرض وخط الطول مطلوبان. | The latitude and the longitude are both required. |
| 27 | msg.import_invalid_latitude | خط العرض ليس رقمًا بين -٩٠ و٩٠. | The latitude is not a number from -90 to 90. |
| 28 | msg.import_invalid_longitude | خط الطول ليس رقمًا بين -١٨٠ و١٨٠. | The longitude is not a number from -180 to 180. |
| 29 | msg.import_outside_province | الموقع خارج المنطقة الشرقية. | The location is outside the Eastern Province. |
| 30 | msg.import_outside_districts | الموقع خارج أحيائك المعيّنة: {districts}. | The location is outside your assigned districts: {districts}. |
| 31 | msg.import_photo_missing | لم تُرفع الصورة «{file}». | The photo "{file}" was not uploaded. |
| 32 | msg.import_photo_type | الصورة يجب أن تكون بصيغة JPG أو PNG. | The photo must be a JPG or PNG image. |
| 33 | msg.import_photo_size | حجم الصورة أكبر من ١٠ ميجابايت. | The photo is larger than 10 MB. |
| 34 | msg.import_duplicate | موجود مسبقًا برقم {assets}. لم يُحفظ. | Already exists as {assets}. Not saved. |
| 35 | msg.import_saved_nearby | تم الحفظ. قريب من أصل من التصنيف نفسه برقم {assets}. | Saved. Near the same category asset {assets}. |
| 36 | msg.import_no_photo | تم الحفظ بدون صورة. | Saved without a photo. |
| 37 | msg.import_saved | تم الحفظ. | Saved. |
| 38 | msg.import_row_error | تعذّر حفظ الصف بسبب خطأ. | The row could not be saved because of an error. |
| 39 | msg.import_result_saved | تم الحفظ | Saved |
| 40 | msg.import_result_saved_nearby | تم الحفظ، قريب | Saved, nearby |
| 41 | msg.import_result_duplicate | مكرر | Duplicate |
| 42 | msg.import_result_rejected | مرفوض | Rejected |
| 43 | msg.import_col_row | رقم الصف | Row number |
| 44 | msg.import_col_result | النتيجة | Result |
| 45 | msg.import_col_reason | السبب | Reason |
| 46 | msg.import_col_asset_no | رقم الأصل | Asset number |
| 47 | msg.import_col_name | الاسم | Name |
| 48 | msg.import_sheet_data | الأصول | Assets |
| 49 | msg.import_sheet_help | التعليمات | Instructions |
| 50 | msg.import_status_good | بحالة جيدة | Good condition |
| 51 | msg.import_status_maint | يحتاج إلى صيانة | Needs maintenance |
| 52 | msg.import_status_out | خارج الخدمة | Out of service |
| 53 | msg.import_sample_light | عمود إنارة، طريق الملك فهد | Street light, King Fahd Road |
| 54 | msg.import_sample_tree | نخلة، الكورنيش | Palm tree, Corniche |
| 55 | msg.import_sample_sign | لوحة إرشادية، الظهران | Guide sign, Dhahran |
| 56 | msg.import_help_title | كيفية تعبئة هذا القالب | How to fill this template |
| 57 | msg.import_help_required | Long text: the column list for the template. Copy from `ar.json` / `en.json`. | Long text: "Required columns: name, category, status, latitude and longitude. notes and photo_1 to photo_3 are optional. Keep the first row as it is." |
| 58 | msg.import_help_values | Long text: copy from `ar.json`. | Long text: "Choose the category and the status from the lists. The latitude and longitude are numbers such as 26.4207 and 50.0888. Arabic digits are accepted." |
| 59 | msg.import_help_province | Long text: copy from `ar.json`. | Long text: "Every location must be inside the Eastern Province. A row outside it is rejected. A Data Entry user with geofencing can only import rows inside the assigned districts." |
| 60 | msg.import_help_duplicates | Long text: copy from `ar.json`. | Long text: "A row with the same category, location and name as an existing asset is skipped and reported as a duplicate. A row near an asset of the same category is saved and marked as nearby in the report." |
| 61 | msg.import_help_photos | Long text: copy from `ar.json`. | Long text: "photo_1 to photo_3 hold photo file names, for example pole12.jpg. Upload the photos with the CSV, as several images or one ZIP. Photos are JPG or PNG, up to 10 MB each. The upload is up to 500 MB per import. A row with no photo names is saved with no photo." |
| 62 | msg.import_help_save | Long text: copy from `ar.json`. | Long text: "Save the sheet as CSV before importing: choose "CSV UTF-8 (Comma delimited)" or the plain "CSV (Comma delimited)". Both keep Arabic text." |
| 63 | msg.import_help_limits | Long text: copy from `ar.json`. | Long text: "Up to 10,000 rows and 10 MB for the CSV file. The sample rows can be deleted." |

Rows 57 to 63 are the template instructions (in the Excel template, not on a screen). Their Arabic text is the same in the server and web files; the glossary can point to the files instead of repeating it.

## B. Naming: glossary keys that the app names differently

The glossary section 7 uses an `import.*` prefix for some row results. The app uses `msg.import_*` on the server and `import.*` on the web for other texts. The same meaning has two keys. Proposal: one key per text, the app's key, and the glossary follows it.

| Glossary key | App key | Note |
|---|---|---|
| import.name_required, import.name_too_long, import.notes_too_long | msg.import_name_required, msg.import_name_too_long, msg.import_notes_too_long | Same text meaning, different wording in the glossary |
| import.unknown_status, import.invalid_latitude, import.invalid_longitude, import.outside_province, import.photo_type, import.photo_size | msg.import_unknown_status, msg.import_invalid_latitude, msg.import_invalid_longitude, msg.import_outside_province, msg.import_photo_type, msg.import_photo_size | Same |
| import.unused_photos | import.unused_label (web: "صور غير مستخدمة" / "Unused photos") | Glossary text has a count; app shows the label only |
| lang.ar, lang.en | none (the app has `lang.switch` only, and the English option text is set in the switch) | Glossary term not used by the app; remove or keep for the switch |

## C. Wording that differs (15 keys in both files)

The glossary section 8 says its text is the expected result. The built app uses different wording for these 15 keys. The guide (TASK-018) uses the **app** text, because it is what the user sees and what QA tests.

`msg.not_found`, `msg.latitude_invalid`, `msg.longitude_invalid`, `msg.location_required`, `msg.outside_province`, `msg.geofence_blocked`, `msg.nearby_warning`, `msg.photo_required`, `msg.photo_max`, `msg.photo_size`, `msg.photo_type`, `msg.edit_conflict`, `msg.date_range_invalid`, `msg.import_file_invalid`, `msg.upload_failed`

Open question raised in `docs/questions/open-questions.md` (Q-071): which text wins. Suggested default: the app text. Then glossary revision 5 follows the app.

Note: `msg.nearby_warning` in the glossary has a `{distance}` placeholder; the app text has none.

## D. Other terminology points found while writing the guide

- **Unit spelling:** resolved. The app now uses "ميجابايت" everywhere, as in the glossary (commit `9ffd9a2`, Q-072 closed).
- **Geofencing message key:** Q-070 named `msg.geofence_role` with different text. Decision D-083 names `msg.geofence_role_invalid` with the text in section A row 7, and the app uses that. This proposal follows D-083 (the decision log wins).
- **English labels in the switch:** the glossary lists `lang.en` "English" and `lang.ar` "العربية". The app shows both names on the switch; no key is needed.
