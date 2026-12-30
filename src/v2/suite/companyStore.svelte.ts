import { parseFormationMonth } from '@/domain/levies';
import { BrandAssetSchema, type BrandAsset } from '@/domain/schemas';
import { EMPTY_SUITE_COMPANY, type SuiteCompanyForm } from './types';

const COMPANY_STORAGE_KEY = 'dingo.web.company.v1';
const DB_NAME = 'dingo-web-suite';
const STORE_NAME = 'assets';
const LOGO_KEY = 'company-logo';

const COMPANY_KEYS = Object.keys(EMPTY_SUITE_COMPANY) as (keyof SuiteCompanyForm)[];

let stateRevision = 0;
let logoWriteQueue: Promise<void> = Promise.resolve();

function sanitizeCompany(input: unknown): SuiteCompanyForm {
  const company: SuiteCompanyForm = { ...EMPTY_SUITE_COMPANY };
  if (!input || typeof input !== 'object' || Array.isArray(input)) return company;
  const record = input as Record<string, unknown>;
  for (const key of COMPANY_KEYS) {
    const value = record[key];
    if (typeof value === 'string') company[key] = value;
  }
  company.formationMonth = parseFormationMonth(company.formationMonth) ? company.formationMonth.trim() : '';
  return company;
}

function readStoredCompany(): unknown {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COMPANY_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function openAssetsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, 1);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
    request.onblocked = () => reject(new Error('IndexedDB open blocked'));
  });
}

async function readStoredLogo(): Promise<BrandAsset | null> {
  if (typeof indexedDB === 'undefined') return null;
  let db: IDBDatabase | null = null;
  try {
    db = await openAssetsDb();
    const database = db;
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = database.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(LOGO_KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB read failed'));
    });
    const parsed = BrandAssetSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

async function writeStoredLogo(logo: BrandAsset | null): Promise<void> {
  const db = await openAssetsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (logo) store.put(logo, LOGO_KEY);
      else store.delete(LOGO_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'));
    });
  } finally {
    db.close();
  }
}

function enqueueLogoWrite(logo: BrandAsset | null): Promise<void> {
  const next = logoWriteQueue.then(() => writeStoredLogo(logo));
  logoWriteQueue = next.catch(() => undefined);
  return next;
}

class CompanyStore {
  company = $state.raw<SuiteCompanyForm>({ ...EMPTY_SUITE_COMPANY });
  logoAsset = $state.raw<BrandAsset | null>(null);

  get displayName(): string {
    return this.company.legalName.trim() || this.company.tradeName.trim() || '';
  }

  load = async (): Promise<void> => {
    const revision = stateRevision;
    this.company = sanitizeCompany(readStoredCompany());
    const logo = await readStoredLogo();
    if (revision === stateRevision) this.logoAsset = logo;
  };

  private async persist(next: SuiteCompanyForm | null, logo: BrandAsset | null): Promise<void> {
    if (typeof window === 'undefined') return;
    stateRevision += 1;
    const company = sanitizeCompany(next);
    const failed: string[] = [];
    try {
      if (next) window.localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(company));
      else window.localStorage.removeItem(COMPANY_STORAGE_KEY);
      this.company = company;
    } catch {
      failed.push('company details');
    }
    if (!next || logo !== this.logoAsset) {
      try {
        await enqueueLogoWrite(logo);
        this.logoAsset = logo;
      } catch {
        failed.push('logo');
      }
    }
    if (failed.length) {
      throw new Error(`Could not ${next ? 'save' : 'clear'} ${failed.join(' and ')} in this browser.`);
    }
  }

  save = (next: SuiteCompanyForm, logo: BrandAsset | null) => this.persist(next, logo);
  clear = () => this.persist(null, null);
}

export const companyStore = new CompanyStore();
