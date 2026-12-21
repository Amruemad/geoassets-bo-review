import type { Role } from '@geoassets/shared';

// The same field rules as the server (US-029, US-004, US-037, D-081, V2-T6). The server stays the authority;
// these only save a round trip and place the message under the right field.
export interface FieldIssue {
  code: string;
  params?: Record<string, number>;
}
export type FieldErrors<K extends string = string> = Partial<Record<K, FieldIssue>>;

export const MAX_CATEGORY_NAME = 60;
export const MAX_FULL_NAME = 100;
const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

const length = (text: string) => [...text].length;

export interface CategoryForm {
  name_ar: string;
  name_en: string;
}

export function validateCategoryForm(form: CategoryForm): {
  errors: FieldErrors<'name_ar' | 'name_en'>;
  value?: { name_ar: string; name_en: string };
} {
  const errors: FieldErrors<'name_ar' | 'name_en'> = {};
  const names = { name_ar: form.name_ar.trim(), name_en: form.name_en.trim() };
  for (const field of ['name_ar', 'name_en'] as const) {
    if (!names[field]) errors[field] = { code: 'msg.required' };
    else if (length(names[field]) > MAX_CATEGORY_NAME) errors[field] = { code: 'msg.max_length', params: { n: MAX_CATEGORY_NAME } };
  }
  if (Object.keys(errors).length > 0) return { errors };
  return { errors, value: names };
}

export interface UserForm {
  full_name: string;
  username: string;
  password: string;
  role: Role | null;
}

export const isValidPassword = (p: string): boolean => p.length >= 8 && p.length <= 200 && /\p{L}/u.test(p) && /\p{Nd}/u.test(p);

export function validateUserForm(
  form: UserForm,
  { creating }: { creating: boolean },
): { errors: FieldErrors<'full_name' | 'username' | 'password' | 'role'> } {
  const errors: FieldErrors<'full_name' | 'username' | 'password' | 'role'> = {};
  if (creating) {
    const name = form.full_name.trim();
    if (!name) errors.full_name = { code: 'msg.required' };
    else if (length(name) > MAX_FULL_NAME) errors.full_name = { code: 'msg.max_length', params: { n: MAX_FULL_NAME } };
    if (!USERNAME_RE.test(form.username.trim().toLowerCase())) errors.username = { code: 'msg.username_rule' };
    if (!isValidPassword(form.password)) errors.password = { code: 'msg.password_rule' };
  }
  if (!form.role) errors.role = { code: 'msg.required' };
  return { errors };
}
