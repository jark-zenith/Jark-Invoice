export type Session = {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: { id: string; email: string };
};

type Result<T = any> = { data: T; error: Error | null };
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const STORAGE_KEY = 'jark_invoice_session';
let session: Session | null = null;
const listeners = new Set<(event: string, value: Session | null) => void>();

function readSession(): Session | null {
  if (session) return session;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    session = raw ? JSON.parse(raw) as Session : null;
  } catch { session = null; }
  return session;
}
function saveSession(value: Session | null) {
  session = value;
  if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  else localStorage.removeItem(STORAGE_KEY);
  listeners.forEach((fn) => fn(value ? 'SIGNED_IN' : 'SIGNED_OUT', value));
}
async function request(path: string, init: RequestInit = {}) {
  const current = readSession();
  const headers = new Headers(init.headers || {});
  headers.set('Content-Type', 'application/json');
  if (current?.access_token) headers.set('Authorization', 'Bearer ' + current.access_token);
  const response = await fetch(API_URL + '/api' + path, { ...init, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) { if (response.status === 401 && current?.access_token) saveSession(null); throw new Error(payload.error || 'Request failed. Please try again.'); }
  return payload;
}

class Query {
  private action: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET';
  private body: any;
  private filters: Array<[string,string,any]> = [];
  private orderBy = '';
  private one = false;
  constructor(private table: string) {}
  select(_columns = '*') { return this; }
  insert(value: any) { this.action = 'POST'; this.body = value; return this; }
  update(value: any) { this.action = 'PATCH'; this.body = value; return this; }
  delete() { this.action = 'DELETE'; return this; }
  eq(field: string, value: any) { this.filters.push(['eq',field,value]); return this; }
  is(field: string, value: any) { this.filters.push(['is',field,value]); return this; }
  in(field: string, value: any[]) { this.filters.push(['in',field,value]); return this; }
  order(field: string, options?: {ascending?: boolean}) { this.orderBy = field + '.' + (options?.ascending === false ? 'desc' : 'asc'); return this; }
  single() { this.one = true; return this; }
  maybeSingle() { this.one = true; return this; }
  async execute(): Promise<Result<any>> {
    try {
      const params = new URLSearchParams();
      this.filters.forEach(([op,field,value]) => params.set(op + '.' + field, op === 'in' ? JSON.stringify(value) : value === null ? 'null' : String(value)));
      if (this.orderBy) params.set('order', this.orderBy);
      const query = params.toString();
      const payload = await request('/' + this.table + (query ? '?' + query : ''), {
        method: this.action,
        ...(this.action === 'GET' || this.action === 'DELETE' ? {} : { body: JSON.stringify(this.body) })
      });
      let data = payload.data ?? null;
      if (this.one && Array.isArray(data)) data = data[0] ?? null;
      return { data, error: null };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e : new Error('Request failed.') };
    }
  }
  then<TResult1 = Result<any>, TResult2 = never>(onfulfilled?: ((value: Result<any>) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null): Promise<TResult1 | TResult2> { return this.execute().then(onfulfilled ?? undefined, onrejected ?? undefined); }
}

export const supabase = {
  from: (table: string) => new Query(table),
  auth: {
    async getSession() { return { data: { session: readSession() }, error: null }; },
    onAuthStateChange(callback: (event: string, value: Session | null) => void) {
      listeners.add(callback);
      return { data: { subscription: { unsubscribe: () => { listeners.delete(callback); } } } };
    },
    async signInWithPassword({email,password}:{email:string;password:string}) {
      try { const data = await request('/auth/login', {method:'POST',body:JSON.stringify({email,password})}); saveSession(data.session); return {data:{session:data.session,user:data.session.user},error:null}; }
      catch(e) { return {data:{session:null,user:null},error:e instanceof Error?e:new Error('Sign in failed.')}; }
    },
    async signUp({email,password}:{email:string;password:string}) {
      try { const data = await request('/auth/signup', {method:'POST',body:JSON.stringify({email,password})}); saveSession(data.session); return {data:{session:data.session,user:data.session.user},error:null}; }
      catch(e) { return {data:{session:null,user:null},error:e instanceof Error?e:new Error('Sign up failed.')}; }
    },
    async signOut() { saveSession(null); return {error:null}; },
    async getUser() {
      try { const data = await request('/auth/me'); return {data:{user:data.user},error:null}; }
      catch(e) { return {data:{user:null},error:e instanceof Error?e:new Error('Unable to read account.')}; }
    }
  }
};
