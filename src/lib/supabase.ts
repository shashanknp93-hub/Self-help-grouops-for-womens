const SUPABASE_PROJECT_ID = 'dwxsrhdosxhszvtsarkx';
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || `https://${SUPABASE_PROJECT_ID}.supabase.co`;
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_vu0XOcYvBruGa2VGbjPN2g_7j5i1bV2';

const getHeaders = () => ({
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
});

export interface AppointmentRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  memberCode?: string;
  date: string;
  time: string;
  serviceType: string;
  notes: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  createdAt: string;
}

/**
 * Inserts a record into a Supabase table via the PostgREST API.
 * Gracefully handles schema differences or missing tables without breaking the UI.
 */
export async function insertToSupabase<T extends Record<string, unknown>>(
  table: string,
  payload: T
): Promise<{ data: unknown | null; error: string | null }> {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { data: null, error: errorText };
    }

    const data = await response.json();
    return { data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { data: null, error: message };
  }
}

/**
 * Fetches records from a Supabase table via the PostgREST API.
 */
export async function fetchFromSupabase<T>(
  table: string,
  query = 'select=*'
): Promise<{ data: T[] | null; error: string | null }> {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { data: null, error: errorText };
    }

    const data = (await response.json()) as T[];
    return { data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { data: null, error: message };
  }
}

/**
 * Fetches all appointments from the user's Supabase database across common table names.
 */
export async function fetchAppointmentsFromSupabase(): Promise<AppointmentRecord[]> {
  const candidateTables = ['appointments', 'appointment_bookings', 'bookings'];

  for (const table of candidateTables) {
    const { data, error } = await fetchFromSupabase<Record<string, unknown>>(table);
    if (!error && data && Array.isArray(data)) {
      return data.map((row, index) => ({
        id: String(row.id ?? `sb_${index}`),
        name: String(row.name || row.full_name || 'SHG Member'),
        phone: String(row.phone || ''),
        email: String(row.email || ''),
        memberCode: row.member_code ? String(row.member_code) : undefined,
        date: String(row.date || row.appointment_date || new Date().toISOString().split('T')[0]),
        time: String(row.time || row.appointment_time || '10:00 AM'),
        serviceType: String(row.service_type || row.purpose || 'SHG Consultation'),
        notes: String(row.notes || ''),
        status: (row.status as AppointmentRecord['status']) || 'Confirmed',
        createdAt: String(row.created_at || new Date().toISOString().split('T')[0]).split('T')[0],
      }));
    }
  }
  return [];
}

/**
 * Saves an appointment booking to the user's Supabase database.
 * Attempts common table and column naming conventions so it works seamlessly with the user's schema.
 */
export async function saveAppointmentToSupabase(
  appointment: Omit<AppointmentRecord, 'id' | 'createdAt' | 'status'>
): Promise<{ success: boolean; insertedId?: string; error?: string }> {
  const candidateTables = ['appointments', 'appointment_bookings', 'bookings'];

  // 1. Primary payload using snake_case standard Supabase columns
  const primaryPayload = {
    name: appointment.name,
    phone: appointment.phone,
    email: appointment.email,
    member_code: appointment.memberCode || null,
    date: appointment.date,
    time: appointment.time,
    service_type: appointment.serviceType,
    notes: appointment.notes || '',
    status: 'Confirmed',
  };

  // 2. Minimal payload in case user's table only has core columns
  const minimalPayload = {
    name: appointment.name,
    email: appointment.email,
    phone: appointment.phone,
    date: appointment.date,
    time: appointment.time,
    notes: `${appointment.serviceType}${appointment.notes ? ' - ' + appointment.notes : ''}`,
  };

  // 3. Ultra-minimal payload (name, phone, date, time)
  const basicPayload = {
    name: appointment.name,
    phone: appointment.phone,
    date: appointment.date,
    time: appointment.time,
  };

  let lastError = '';

  const extractId = (data: unknown): string | undefined => {
    if (Array.isArray(data) && data.length > 0 && data[0] && typeof data[0] === 'object' && 'id' in data[0]) {
      return String((data[0] as Record<string, unknown>).id);
    }
    return undefined;
  };

  for (const table of candidateTables) {
    const res1 = await insertToSupabase(table, primaryPayload);
    if (!res1.error) return { success: true, insertedId: extractId(res1.data) };
    lastError = res1.error;

    const res2 = await insertToSupabase(table, minimalPayload);
    if (!res2.error) return { success: true, insertedId: extractId(res2.data) };

    const res3 = await insertToSupabase(table, basicPayload);
    if (!res3.error) return { success: true, insertedId: extractId(res3.data) };
  }

  return { success: false, error: lastError };
}

/**
 * Updates an existing appointment in the user's Supabase database via PATCH.
 */
export async function updateAppointmentInSupabase(
  id: string,
  updates: Partial<Omit<AppointmentRecord, 'id' | 'createdAt'>>
): Promise<boolean> {
  const candidateTables = ['appointments', 'appointment_bookings', 'bookings'];

  const fullPayload: Record<string, unknown> = {};
  if (updates.name !== undefined) fullPayload.name = updates.name;
  if (updates.phone !== undefined) fullPayload.phone = updates.phone;
  if (updates.email !== undefined) fullPayload.email = updates.email;
  if (updates.memberCode !== undefined) fullPayload.member_code = updates.memberCode;
  if (updates.date !== undefined) fullPayload.date = updates.date;
  if (updates.time !== undefined) fullPayload.time = updates.time;
  if (updates.serviceType !== undefined) fullPayload.service_type = updates.serviceType;
  if (updates.notes !== undefined) fullPayload.notes = updates.notes;
  if (updates.status !== undefined) fullPayload.status = updates.status;

  const minimalPayload: Record<string, unknown> = {};
  if (updates.name !== undefined) minimalPayload.name = updates.name;
  if (updates.phone !== undefined) minimalPayload.phone = updates.phone;
  if (updates.email !== undefined) minimalPayload.email = updates.email;
  if (updates.date !== undefined) minimalPayload.date = updates.date;
  if (updates.time !== undefined) minimalPayload.time = updates.time;
  if (updates.notes !== undefined) minimalPayload.notes = updates.notes;
  if (updates.status !== undefined) minimalPayload.status = updates.status;

  for (const table of candidateTables) {
    try {
      const res1 = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(fullPayload),
      });
      if (res1.ok) return true;

      const res2 = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(minimalPayload),
      });
      if (res2.ok) return true;
    } catch {
      // continue trying next candidate table
    }
  }

  return false;
}

/**
 * Deletes an appointment record from the user's Supabase database via DELETE.
 */
export async function deleteAppointmentFromSupabase(id: string): Promise<boolean> {
  const candidateTables = ['appointments', 'appointment_bookings', 'bookings'];

  for (const table of candidateTables) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      if (res.ok) return true;
    } catch {
      // continue trying next candidate table
    }
  }

  return false;
}
