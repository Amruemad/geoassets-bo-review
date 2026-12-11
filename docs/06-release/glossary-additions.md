# GeoAssets: glossary additions (proposal, TASK-018)

| Field | Value |
|---|---|
| Owner | Business Analyst |
| Status | PROPOSAL for Lead review. `docs/01-business-analysis/glossary.md` (revision 4, APPROVED) is **not edited**. |
| Compared | `app/server/src/core/messages/ar.json` and `en.json` (92 keys each, `msg.*`) against `glossary.md` sections 7 and 8 |
| Result | **63 of the 92 server message keys are not in the glossary.** 29 are in it. 15 of those 29 have different wording in the glossary and in the app (section C). |

The Developer added the keys in TB-032 and TB-033 (`msg.unauthorized`, `msg.user_not_found`, `msg.bad_request`, `msg.method_not_allowed`, `msg.route_not_found`, `msg.server_error`, `msg.geofence_role_invalid`, `msg.category_not_found`, and the `msg.import_*` keys). The texts below are copied from the server files, so the Arabic and English stay in step with the app.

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
| 10 | msg.import_reason_too_large | حجم ملف CSV أكبر من ١٠ ميغابايت. | The CSV file is larger than 10 MB. |
| 11 | msg.import_reason_upload_too_large | حجم الملفات معًا أكبر من ٥٠٠ ميغابايت. قسّم الاستيراد إلى عدة عمليات. | The files together are larger than 500 MB. Split the survey into several imports. |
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
| 33 | msg.import_photo_size | حجم الصورة أكبر من ١٠ ميغابايت. | The photo is larger than 10 MB. |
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

- **Unit spelling:** the app uses both "ميغابايت" (server messages, e.g. `msg.photo_size`) and "ميجابايت" (web labels, e.g. `import.size_mb`, `photo.rules`). The glossary uses "ميجابايت". Proposal: one form, "ميجابايت", everywhere, in both files. Raised as Q-072.
- **Geofencing message key:** Q-070 named `msg.geofence_role` with different text. Decision D-083 names `msg.geofence_role_invalid` with the text in section A row 7, and the app uses that. This proposal follows D-083 (the decision log wins).
- **English labels in the switch:** the glossary lists `lang.en` "English" and `lang.ar` "العربية". The app shows both names on the switch; no key is needed.
