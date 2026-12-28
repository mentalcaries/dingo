use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Duration;

use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

const SCHEMA_VERSION: &str = "1";
const DB_FILE_NAME: &str = "tt-payslip.sqlite";

const SCHEMA_SQL: &str = r#"
CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS company_profile (
    id TEXT PRIMARY KEY,
    updated_at TEXT,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS brand_assets (
    id TEXT PRIMARY KEY,
    mime_type TEXT,
    byte_size INTEGER,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY,
    employee_number TEXT,
    status TEXT,
    full_name TEXT,
    updated_at TEXT,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rate_tables (
    id TEXT PRIMARY KEY,
    tax_year INTEGER,
    effective_from TEXT,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payslips (
    id TEXT PRIMARY KEY,
    employee_id TEXT,
    tax_year INTEGER,
    month INTEGER,
    issue_ref TEXT,
    generated_at TEXT,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS voided_payslips (
    issue_ref TEXT PRIMARY KEY,
    voided_at TEXT,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS drafts (
    id TEXT PRIMARY KEY,
    draft_key TEXT,
    employee_id TEXT,
    tax_year INTEGER,
    month INTEGER,
    updated_at TEXT,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS remittances (
    id TEXT PRIMARY KEY,
    tax_year INTEGER,
    month INTEGER,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY,
    updated_at TEXT,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    at TEXT,
    action TEXT,
    entity TEXT,
    entity_id TEXT,
    detail TEXT
);
"#;

const CLEAR_SQL: &str = r#"
DELETE FROM meta;
DELETE FROM company_profile;
DELETE FROM brand_assets;
DELETE FROM employees;
DELETE FROM rate_tables;
DELETE FROM payslips;
DELETE FROM voided_payslips;
DELETE FROM drafts;
DELETE FROM remittances;
DELETE FROM settings;
DELETE FROM audit_log;
DELETE FROM sqlite_sequence WHERE name = 'audit_log';
"#;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DbInfo {
    pub path: String,
    pub size_bytes: u64,
    pub exists: bool,
}

#[derive(Debug, Clone)]
pub struct Database {
    path: PathBuf,
}

impl Database {
    pub fn new(data_dir: &Path) -> Result<Self, String> {
        fs::create_dir_all(data_dir).map_err(|e| {
            format!(
                "could not create database directory {}: {e}",
                data_dir.display()
            )
        })?;
        let db = Self {
            path: data_dir.join(DB_FILE_NAME),
        };
        db.ensure_ready()?;
        Ok(db)
    }

    #[cfg(test)]
    fn from_dir(data_dir: &Path) -> Result<Self, String> {
        Self::new(data_dir)
    }

    fn connect(&self) -> Result<Connection, String> {
        let conn = Connection::open(&self.path).map_err(|e| {
            format!(
                "could not open database {}: {e}",
                self.path.display()
            )
        })?;
        conn.busy_timeout(Duration::from_millis(5000))
            .map_err(|e| format!("could not set busy timeout: {e}"))?;
        conn.execute_batch(
            "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL;",
        )
        .map_err(|e| format!("could not configure SQLite pragmas: {e}"))?;
        Ok(conn)
    }

    fn ensure_ready(&self) -> Result<(), String> {
        if let Some(parent) = self.path.parent() {
            fs::create_dir_all(parent).map_err(|e| {
                format!(
                    "could not create database directory {}: {e}",
                    parent.display()
                )
            })?;
        }
        let conn = self.connect()?;
        conn.execute_batch(SCHEMA_SQL)
            .map_err(|e| format!("could not create database schema: {e}"))?;
        Ok(())
    }

    pub fn load_all(&self) -> Result<Option<Value>, String> {
        let conn = self.connect()?;
        let schema_version: Option<String> = conn
            .query_row(
                "SELECT value FROM meta WHERE key = 'schema_version'",
                [],
                |row| row.get(0),
            )
            .optional()
            .map_err(|e| format!("could not read meta: {e}"))?;
        if schema_version.is_none() {
            return Ok(None);
        }

        let mut meta = Map::new();
        {
            let mut stmt = conn
                .prepare("SELECT key, value FROM meta ORDER BY key")
                .map_err(|e| format!("could not read meta: {e}"))?;
            let rows = stmt
                .query_map([], |row| {
                    Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
                })
                .map_err(|e| format!("could not read meta: {e}"))?;
            for row in rows {
                let (key, value) = row.map_err(|e| format!("could not read meta: {e}"))?;
                meta.insert(key, Value::String(value));
            }
        }

        let company_profile = load_single(&conn, "company_profile")?;
        let settings = load_single(&conn, "settings")?;
        let brand_assets = load_payload_list(&conn, "brand_assets")?;
        let employees = load_payload_list(&conn, "employees")?;
        let rate_tables = load_payload_list(&conn, "rate_tables")?;
        let payslips = load_payload_list(&conn, "payslips")?;
        let voided_payslips = load_payload_list(&conn, "voided_payslips")?;
        let drafts = load_payload_list(&conn, "drafts")?;
        let remittances = load_payload_list(&conn, "remittances")?;
        let audit_log = load_audit_log(&conn)?;

        let mut root = Map::new();
        root.insert("meta".into(), Value::Object(meta));
        root.insert(
            "companyProfile".into(),
            company_profile.unwrap_or(Value::Null),
        );
        root.insert("brandAssets".into(), Value::Array(brand_assets));
        root.insert("employees".into(), Value::Array(employees));
        root.insert("rateTables".into(), Value::Array(rate_tables));
        root.insert("payslips".into(), Value::Array(payslips));
        root.insert(
            "voidedPayslips".into(),
            Value::Array(voided_payslips),
        );
        root.insert("drafts".into(), Value::Array(drafts));
        root.insert("remittances".into(), Value::Array(remittances));
        root.insert("settings".into(), settings.unwrap_or(Value::Null));
        root.insert("auditLog".into(), Value::Array(audit_log));
        Ok(Some(Value::Object(root)))
    }

    pub fn save_all(&self, payload: Value) -> Result<(), String> {
        let root = payload
            .as_object()
            .ok_or_else(|| "database payload must be a JSON object".to_string())?;

        // Validate the whole payload before touching SQLite so malformed input
        // can never replace previously saved data.
        let meta_obj = optional_object(root, "meta")?;
        let company_profile = optional_object(root, "companyProfile")?;
        let settings = optional_object(root, "settings")?;
        let brand_assets = object_array(root, "brandAssets")?;
        let employees = object_array(root, "employees")?;
        let rate_tables = object_array(root, "rateTables")?;
        let payslips = object_array(root, "payslips")?;
        let voided_payslips = object_array(root, "voidedPayslips")?;
        let drafts = object_array(root, "drafts")?;
        let remittances = object_array(root, "remittances")?;
        let audit_log = object_array(root, "auditLog")?;

        let payload_migrated = meta_obj
            .and_then(|m| m.get("indexeddb_migrated"))
            .and_then(parse_migrated_flag);

        let mut conn = self.connect()?;
        let existing_migrated: Option<String> = conn
            .query_row(
                "SELECT value FROM meta WHERE key = 'indexeddb_migrated'",
                [],
                |row| row.get(0),
            )
            .optional()
            .map_err(|e| format!("could not read meta: {e}"))?;

        let indexeddb_migrated = match payload_migrated {
            Some(flag) => flag.to_string(),
            None => existing_migrated.unwrap_or_else(|| "false".to_string()),
        };

        let mut extra_meta: Vec<(String, String)> = Vec::new();
        if let Some(meta) = meta_obj {
            for (key, value) in meta {
                if key == "schema_version" || key == "indexeddb_migrated" {
                    continue;
                }
                match value {
                    Value::String(s) => extra_meta.push((key.clone(), s.clone())),
                    Value::Bool(b) => extra_meta.push((key.clone(), b.to_string())),
                    Value::Number(n) => extra_meta.push((key.clone(), n.to_string())),
                    _ => {}
                }
            }
        }

        let tx = conn
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .map_err(|e| format!("could not start database transaction: {e}"))?;

        tx.execute_batch(CLEAR_SQL)
            .map_err(|e| format!("could not clear database tables: {e}"))?;

        tx.execute(
            "INSERT INTO meta (key, value) VALUES (?1, ?2)",
            params!["schema_version", SCHEMA_VERSION],
        )
        .map_err(|e| format!("could not write meta: {e}"))?;
        tx.execute(
            "INSERT INTO meta (key, value) VALUES (?1, ?2)",
            params!["indexeddb_migrated", indexeddb_migrated],
        )
        .map_err(|e| format!("could not write meta: {e}"))?;
        for (key, value) in &extra_meta {
            tx.execute(
                "INSERT INTO meta (key, value) VALUES (?1, ?2)",
                params![key, value],
            )
            .map_err(|e| format!("could not write meta: {e}"))?;
        }

        if let Some(obj) = company_profile {
            let payload_text = payload_json(obj)?;
            tx.execute(
                "INSERT INTO company_profile (id, updated_at, payload) VALUES (?1, ?2, ?3)",
                params![
                    "default",
                    string_field(obj, &["updatedAt", "updated_at"]),
                    payload_text
                ],
            )
            .map_err(|e| format!("could not write company profile: {e}"))?;
        }

        if let Some(obj) = settings {
            let payload_text = payload_json(obj)?;
            tx.execute(
                "INSERT INTO settings (id, updated_at, payload) VALUES (?1, ?2, ?3)",
                params![
                    "default",
                    string_field(obj, &["updatedAt", "updated_at"]),
                    payload_text
                ],
            )
            .map_err(|e| format!("could not write settings: {e}"))?;
        }

        for (index, obj) in brand_assets.iter().enumerate() {
            let payload_text = payload_json(obj)?;
            let id = string_field(obj, &["id"]).unwrap_or_else(|| format!("asset_{index}"));
            let mime = string_field(obj, &["mime", "mimeType", "mime_type"]);
            let byte_size = int_field(obj, &["byteSize", "byte_size"]);
            tx.execute(
                "INSERT INTO brand_assets (id, mime_type, byte_size, payload) VALUES (?1, ?2, ?3, ?4)",
                params![id, mime, byte_size, payload_text],
            )
            .map_err(|e| format!("could not write brand asset {index}: {e}"))?;
        }

        for (index, obj) in employees.iter().enumerate() {
            let payload_text = payload_json(obj)?;
            let id = string_field(obj, &["id"]).unwrap_or_else(|| format!("employee_{index}"));
            let employee_number = string_field(obj, &["employeeNumber", "employee_number"]);
            let status = string_field(obj, &["status"]);
            let full_name = string_field(obj, &["fullName", "full_name"]);
            let updated_at = string_field(obj, &["updatedAt", "updated_at"]);
            tx.execute(
                "INSERT INTO employees (id, employee_number, status, full_name, updated_at, payload) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![id, employee_number, status, full_name, updated_at, payload_text],
            )
            .map_err(|e| format!("could not write employee {index}: {e}"))?;
        }

        for (index, obj) in rate_tables.iter().enumerate() {
            let payload_text = payload_json(obj)?;
            let id = string_field(obj, &["id"]).unwrap_or_else(|| format!("rate_table_{index}"));
            let tax_year = int_field(obj, &["taxYear", "tax_year"]);
            let effective_from = string_field(obj, &["effectiveFrom", "effective_from"]);
            tx.execute(
                "INSERT INTO rate_tables (id, tax_year, effective_from, payload) VALUES (?1, ?2, ?3, ?4)",
                params![id, tax_year, effective_from, payload_text],
            )
            .map_err(|e| format!("could not write rate table {index}: {e}"))?;
        }

        for (index, obj) in payslips.iter().enumerate() {
            let payload_text = payload_json(obj)?;
            let employee_id = string_field(obj, &["employeeId", "employee_id"]);
            let tax_year = int_field(obj, &["taxYear", "tax_year"]);
            let month = int_field(obj, &["month"]);
            let issue_ref = string_field(obj, &["issueRef", "issue_ref"]);
            let generated_at = string_field(obj, &["generatedAt", "generated_at"]);
            let id = string_field(obj, &["id"]).unwrap_or_else(|| match (&employee_id, tax_year, month) {
                (Some(employee), Some(year), Some(month)) => {
                    format!("ps_{employee}_{year}_{month:02}")
                }
                _ => format!("payslip_{index}"),
            });
            tx.execute(
                "INSERT INTO payslips (id, employee_id, tax_year, month, issue_ref, generated_at, payload) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![id, employee_id, tax_year, month, issue_ref, generated_at, payload_text],
            )
            .map_err(|e| format!("could not write payslip {index}: {e}"))?;
        }

        for (index, obj) in voided_payslips.iter().enumerate() {
            let payload_text = payload_json(obj)?;
            let issue_ref = string_field(obj, &["issueRef", "issue_ref"])
                .or_else(|| {
                    obj.get("snapshot")
                        .and_then(Value::as_object)
                        .and_then(|s| string_field(s, &["issueRef", "issue_ref"]))
                })
                .unwrap_or_else(|| format!("voided_{index}"));
            let voided_at = string_field(obj, &["voidedAt", "voided_at"]);
            tx.execute(
                "INSERT INTO voided_payslips (issue_ref, voided_at, payload) VALUES (?1, ?2, ?3)",
                params![issue_ref, voided_at, payload_text],
            )
            .map_err(|e| format!("could not write voided payslip {index}: {e}"))?;
        }

        for (index, obj) in drafts.iter().enumerate() {
            let payload_text = payload_json(obj)?;
            let id = string_field(obj, &["id"]).unwrap_or_else(|| format!("draft_{index}"));
            let draft_key = string_field(obj, &["draftKey", "draft_key"]);
            let employee_id = string_field(obj, &["employeeId", "employee_id"]);
            let tax_year = int_field(obj, &["taxYear", "tax_year"]);
            let month = int_field(obj, &["month"]);
            let updated_at = string_field(obj, &["updatedAt", "updated_at"]);
            tx.execute(
                "INSERT INTO drafts (id, draft_key, employee_id, tax_year, month, updated_at, payload) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![id, draft_key, employee_id, tax_year, month, updated_at, payload_text],
            )
            .map_err(|e| format!("could not write draft {index}: {e}"))?;
        }

        for (index, obj) in remittances.iter().enumerate() {
            let payload_text = payload_json(obj)?;
            let tax_year = int_field(obj, &["taxYear", "tax_year"]);
            let month = int_field(obj, &["month"]);
            let id = string_field(obj, &["id"]).unwrap_or_else(|| match (tax_year, month) {
                (Some(year), Some(month)) => format!("rem_{year}_{month:02}"),
                _ => format!("remittance_{index}"),
            });
            tx.execute(
                "INSERT INTO remittances (id, tax_year, month, payload) VALUES (?1, ?2, ?3, ?4)",
                params![id, tax_year, month, payload_text],
            )
            .map_err(|e| format!("could not write remittance {index}: {e}"))?;
        }

        for (index, obj) in audit_log.iter().enumerate() {
            let at = string_field(obj, &["at"]);
            let action = string_field(obj, &["action"]);
            let entity = string_field(obj, &["entity"]);
            let entity_id = string_field(obj, &["entityId", "entity_id"]);
            let detail = string_field(obj, &["detail"]);
            let explicit_id = int_field(obj, &["id"]).filter(|id| *id > 0);
            if let Some(id) = explicit_id {
                tx.execute(
                    "INSERT INTO audit_log (id, at, action, entity, entity_id, detail) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                    params![id, at, action, entity, entity_id, detail],
                )
                .map_err(|e| format!("could not write audit log entry {index}: {e}"))?;
            } else {
                tx.execute(
                    "INSERT INTO audit_log (at, action, entity, entity_id, detail) VALUES (?1, ?2, ?3, ?4, ?5)",
                    params![at, action, entity, entity_id, detail],
                )
                .map_err(|e| format!("could not write audit log entry {index}: {e}"))?;
            }
        }

        tx.commit()
            .map_err(|e| format!("could not commit database transaction: {e}"))?;
        Ok(())
    }

    pub fn info(&self) -> Result<DbInfo, String> {
        let path = self.path.to_string_lossy().into_owned();
        match fs::metadata(&self.path) {
            Ok(metadata) => Ok(DbInfo {
                path,
                size_bytes: metadata.len(),
                exists: true,
            }),
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(DbInfo {
                path,
                size_bytes: 0,
                exists: false,
            }),
            Err(err) => Err(format!(
                "could not read database metadata {}: {err}",
                self.path.display()
            )),
        }
    }

    pub fn reveal_folder(&self) -> Result<(), String> {
        self.ensure_ready()?;
        let path = &self.path;
        let dir = path
            .parent()
            .ok_or_else(|| format!("database path has no parent folder: {}", path.display()))?;
        let path_arg = path.to_string_lossy().into_owned();
        let dir_arg = dir.to_string_lossy().into_owned();
        let file_exists = path.exists();

        #[cfg(target_os = "macos")]
        let status = if file_exists {
            Command::new("open").arg("-R").arg(&path_arg).status()
        } else {
            Command::new("open").arg(&dir_arg).status()
        };

        #[cfg(target_os = "windows")]
        let status = if file_exists {
            Command::new("explorer")
                .arg(format!("/select,{path_arg}"))
                .status()
        } else {
            Command::new("explorer").arg(&dir_arg).status()
        };

        #[cfg(not(any(target_os = "macos", target_os = "windows")))]
        let status = if file_exists {
            Command::new("xdg-open").arg(dir).status()
        } else {
            Command::new("xdg-open").arg(&dir_arg).status()
        };

        let status = status.map_err(|e| format!("could not open file manager: {e}"))?;
        if status.success() {
            Ok(())
        } else {
            Err(format!("file manager exited with status {status}"))
        }
    }
}

fn load_single(conn: &Connection, table: &str) -> Result<Option<Value>, String> {
    let sql = format!("SELECT payload FROM {table} ORDER BY rowid LIMIT 1");
    let payload: Option<String> = conn
        .query_row(&sql, [], |row| row.get(0))
        .optional()
        .map_err(|e| format!("could not read {table}: {e}"))?;
    match payload {
        Some(text) => parse_payload(&text, table).map(Some),
        None => Ok(None),
    }
}

fn load_payload_list(conn: &Connection, table: &str) -> Result<Vec<Value>, String> {
    let sql = format!("SELECT payload FROM {table} ORDER BY rowid");
    let mut stmt = conn
        .prepare(&sql)
        .map_err(|e| format!("could not read {table}: {e}"))?;
    let rows = stmt
        .query_map([], |row| row.get::<_, String>(0))
        .map_err(|e| format!("could not read {table}: {e}"))?;
    let mut items = Vec::new();
    for row in rows {
        let text = row.map_err(|e| format!("could not read {table}: {e}"))?;
        items.push(parse_payload(&text, table)?);
    }
    Ok(items)
}

fn load_audit_log(conn: &Connection) -> Result<Vec<Value>, String> {
    let mut stmt = conn
        .prepare("SELECT id, at, action, entity, entity_id, detail FROM audit_log ORDER BY id")
        .map_err(|e| format!("could not read audit log: {e}"))?;
    let rows = stmt
        .query_map([], |row| {
            Ok((
                row.get::<_, i64>(0)?,
                row.get::<_, Option<String>>(1)?,
                row.get::<_, Option<String>>(2)?,
                row.get::<_, Option<String>>(3)?,
                row.get::<_, Option<String>>(4)?,
                row.get::<_, Option<String>>(5)?,
            ))
        })
        .map_err(|e| format!("could not read audit log: {e}"))?;
    let mut entries = Vec::new();
    for row in rows {
        let (id, at, action, entity, entity_id, detail) =
            row.map_err(|e| format!("could not read audit log: {e}"))?;
        let mut entry = Map::new();
        entry.insert("id".into(), Value::from(id));
        entry.insert("at".into(), Value::from(at.unwrap_or_default()));
        entry.insert("action".into(), Value::from(action.unwrap_or_default()));
        entry.insert("entity".into(), Value::from(entity.unwrap_or_default()));
        if let Some(entity_id) = entity_id {
            entry.insert("entityId".into(), Value::from(entity_id));
        }
        if let Some(detail) = detail {
            entry.insert("detail".into(), Value::from(detail));
        }
        entries.push(Value::Object(entry));
    }
    Ok(entries)
}

fn parse_payload(text: &str, table: &str) -> Result<Value, String> {
    serde_json::from_str::<Value>(text)
        .map_err(|e| format!("stored payload in {table} is not valid JSON: {e}"))
}

fn optional_object<'a>(
    root: &'a Map<String, Value>,
    key: &str,
) -> Result<Option<&'a Map<String, Value>>, String> {
    match root.get(key) {
        None | Some(Value::Null) => Ok(None),
        Some(Value::Object(obj)) => Ok(Some(obj)),
        Some(_) => Err(format!("{key} must be a JSON object or null")),
    }
}

fn object_array<'a>(
    root: &'a Map<String, Value>,
    key: &str,
) -> Result<Vec<&'a Map<String, Value>>, String> {
    match root.get(key) {
        None | Some(Value::Null) => Ok(Vec::new()),
        Some(Value::Array(items)) => items
            .iter()
            .enumerate()
            .map(|(index, item)| {
                item.as_object()
                    .ok_or_else(|| format!("{key}[{index}] must be a JSON object"))
            })
            .collect(),
        Some(_) => Err(format!("{key} must be an array")),
    }
}

fn parse_migrated_flag(value: &Value) -> Option<bool> {
    match value {
        Value::Bool(flag) => Some(*flag),
        Value::String(text) => match text.trim().to_ascii_lowercase().as_str() {
            "true" => Some(true),
            "false" => Some(false),
            _ => None,
        },
        _ => None,
    }
}

fn first_value<'a>(obj: &'a Map<String, Value>, keys: &[&str]) -> Option<&'a Value> {
    keys.iter()
        .find_map(|key| obj.get(*key).filter(|value| !value.is_null()))
}

fn string_field(obj: &Map<String, Value>, keys: &[&str]) -> Option<String> {
    match first_value(obj, keys)? {
        Value::String(text) => Some(text.clone()),
        Value::Number(number) => Some(number.to_string()),
        Value::Bool(flag) => Some(flag.to_string()),
        _ => None,
    }
}

fn int_field(obj: &Map<String, Value>, keys: &[&str]) -> Option<i64> {
    match first_value(obj, keys)? {
        Value::Number(number) => number.as_i64().or_else(|| number.as_f64().map(|f| f as i64)),
        Value::String(text) => text.trim().parse::<i64>().ok(),
        _ => None,
    }
}

fn payload_json(obj: &Map<String, Value>) -> Result<String, String> {
    serde_json::to_string(&Value::Object(obj.clone()))
        .map_err(|e| format!("could not serialize payload: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::ffi::OsString;
    use std::sync::atomic::{AtomicU64, Ordering};
    use std::time::{SystemTime, UNIX_EPOCH};

    static NEXT_ID: AtomicU64 = AtomicU64::new(0);

    struct TempDir {
        path: PathBuf,
    }

    impl TempDir {
        fn new(label: &str) -> Self {
            let nanos = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0);
            let id = NEXT_ID.fetch_add(1, Ordering::SeqCst);
            let mut name = OsString::from("tt-payslip-db-test-");
            name.push(format!("{label}-{}-{nanos}-{id}", std::process::id()));
            let path = std::env::temp_dir().join(name);
            fs::create_dir_all(&path).expect("create temp dir");
            Self { path }
        }
    }

    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.path);
        }
    }

    fn open_db(label: &str) -> (TempDir, Database) {
        let dir = TempDir::new(label);
        let db = Database::from_dir(&dir.path).expect("open database");
        (dir, db)
    }

    fn table_names(db: &Database) -> Vec<String> {
        let conn = Connection::open(&db.path).expect("open raw connection");
        let mut stmt = conn
            .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
            .expect("prepare table query");
        stmt.query_map([], |row| row.get::<_, String>(0))
            .expect("query tables")
            .map(|row| row.expect("table name"))
            .collect()
    }

    fn journal_mode(db: &Database) -> String {
        let conn = Connection::open(&db.path).expect("open raw connection");
        conn.query_row("PRAGMA journal_mode", [], |row| row.get::<_, String>(0))
            .expect("read journal mode")
    }

    fn sample_payload() -> Value {
        json!({
            "meta": {
                "schema_version": "1",
                "indexeddb_migrated": true,
                "app_version": "2.1.0",
                "last_device": "studio-mac"
            },
            "companyProfile": {
                "id": "default",
                "legalName": "Laventille Ledger Ltd",
                "address": "12 Piccadilly Street, Port of Spain",
                "updatedAt": "2026-01-05T09:00:00.000Z"
            },
            "brandAssets": [
                {
                    "id": "logo_1",
                    "mime": "image/png",
                    "dataUrl": "data:image/png;base64,AAAA",
                    "width": 64,
                    "height": 64,
                    "byteSize": 1234,
                    "createdAt": "2026-01-05T09:00:00.000Z"
                }
            ],
            "employees": [
                {
                    "id": "emp_1",
                    "employeeNumber": "EMP-001",
                    "status": "active",
                    "fullName": "Asha Ramlogan",
                    "monthlySalaryCents": 1250000,
                    "updatedAt": "2026-01-05T09:00:00.000Z"
                },
                {
                    "id": "emp_2",
                    "employeeNumber": "EMP-002",
                    "status": "archived",
                    "fullName": "Kareem Joseph",
                    "monthlySalaryCents": 980000,
                    "updatedAt": "2026-01-06T09:00:00.000Z"
                }
            ],
            "rateTables": [
                {
                    "id": "rates_2026",
                    "taxYear": 2026,
                    "effectiveFrom": "2026-01-01",
                    "revision": 1
                }
            ],
            "payslips": [
                {
                    "id": "ps_emp_1_2026_01",
                    "issueRef": "ISS-2026-0001",
                    "employeeId": "emp_1",
                    "taxYear": 2026,
                    "month": 1,
                    "generatedAt": "2026-01-28T15:30:00.000Z",
                    "netPayCents": 1000000
                }
            ],
            "voidedPayslips": [
                {
                    "issueRef": "ISS-2026-0000",
                    "voidedAt": "2026-01-29T10:00:00.000Z",
                    "reason": "Typo in employee name",
                    "snapshot": { "id": "ps_emp_2_2026_01" }
                }
            ],
            "drafts": [
                {
                    "id": "draft_1",
                    "draftKey": "emp_1:2026:2",
                    "employeeId": "emp_1",
                    "taxYear": 2026,
                    "month": 2,
                    "updatedAt": "2026-02-02T08:15:00.000Z"
                }
            ],
            "remittances": [
                {
                    "id": "2026-01",
                    "taxYear": 2026,
                    "month": 1,
                    "paidNibtt": false,
                    "paidIrd": false
                }
            ],
            "settings": {
                "id": "default",
                "setupDismissed": true,
                "paper": "A4",
                "updatedAt": "2026-01-05T09:00:00.000Z"
            },
            "auditLog": [
                {
                    "id": 4,
                    "at": "2026-01-05T09:00:00.000Z",
                    "action": "company.saved",
                    "entity": "company",
                    "entityId": "default",
                    "detail": "Updated company profile"
                },
                {
                    "at": "2026-01-28T15:30:00.000Z",
                    "action": "payslip.issued",
                    "entity": "payslip",
                    "entityId": "emp_1"
                }
            ]
        })
    }

    #[test]
    fn creates_schema_and_uses_wal() {
        let (_dir, db) = open_db("schema");
        assert!(db.path.exists());

        let tables = table_names(&db);
        for expected in [
            "meta",
            "company_profile",
            "brand_assets",
            "employees",
            "rate_tables",
            "payslips",
            "voided_payslips",
            "drafts",
            "remittances",
            "settings",
            "audit_log",
        ] {
            assert!(
                tables.iter().any(|name| name == expected),
                "missing table {expected} in {tables:?}"
            );
        }

        assert_eq!(journal_mode(&db), "wal");
        assert_eq!(db.load_all().expect("load fresh database"), None);
    }

    #[test]
    fn reopening_existing_database_keeps_data() {
        let dir = TempDir::new("reopen");
        {
            let db = Database::from_dir(&dir.path).expect("open database");
            db.save_all(json!({
                "meta": { "indexeddb_migrated": "true" },
                "employees": [{ "id": "emp_1", "fullName": "Asha Ramlogan" }]
            }))
            .expect("save");
        }
        let db = Database::from_dir(&dir.path).expect("reopen database");
        let loaded = db.load_all().expect("load").expect("initialised");
        assert_eq!(
            loaded["employees"][0]["fullName"],
            Value::String("Asha Ramlogan".into())
        );
        assert_eq!(
            loaded["meta"]["indexeddb_migrated"],
            Value::String("true".into())
        );
        assert_eq!(journal_mode(&db), "wal");
    }

    #[test]
    fn save_all_then_load_all_round_trips() {
        let (_dir, db) = open_db("roundtrip");
        let payload = sample_payload();
        db.save_all(payload.clone()).expect("save payload");

        let loaded = db.load_all().expect("load").expect("initialised snapshot");

        let meta = loaded["meta"].as_object().expect("meta object");
        assert_eq!(meta.get("schema_version"), Some(&json!("1")));
        assert_eq!(meta.get("indexeddb_migrated"), Some(&json!("true")));
        assert_eq!(meta.get("app_version"), Some(&json!("2.1.0")));
        assert_eq!(meta.get("last_device"), Some(&json!("studio-mac")));

        for key in [
            "companyProfile",
            "brandAssets",
            "employees",
            "rateTables",
            "payslips",
            "voidedPayslips",
            "drafts",
            "remittances",
            "settings",
        ] {
            assert_eq!(loaded[key], payload[key], "round-trip mismatch for {key}");
        }

        let audit = loaded["auditLog"].as_array().expect("audit array");
        assert_eq!(audit.len(), 2);
        assert_eq!(audit[0]["id"], json!(4));
        assert_eq!(audit[0]["action"], json!("company.saved"));
        assert_eq!(audit[0]["entityId"], json!("default"));
        assert_eq!(audit[0]["detail"], json!("Updated company profile"));
        assert_eq!(audit[1]["id"], json!(5));
        assert_eq!(audit[1]["action"], json!("payslip.issued"));
        assert_eq!(audit[1]["entityId"], json!("emp_1"));
        assert!(audit[1].get("detail").is_none());
    }

    #[test]
    fn indexed_columns_are_extracted_from_payloads() {
        let (_dir, db) = open_db("indexed");
        db.save_all(sample_payload()).expect("save payload");

        let conn = Connection::open(&db.path).expect("open raw connection");
        let employee: (String, String, String) = conn
            .query_row(
                "SELECT employee_number, status, full_name FROM employees WHERE id = 'emp_1'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
            )
            .expect("employee row");
        assert_eq!(
            employee,
            ("EMP-001".into(), "active".into(), "Asha Ramlogan".into())
        );

        let asset: (String, i64) = conn
            .query_row(
                "SELECT mime_type, byte_size FROM brand_assets WHERE id = 'logo_1'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .expect("asset row");
        assert_eq!(asset, ("image/png".into(), 1234));

        let rates: (i64, String) = conn
            .query_row(
                "SELECT tax_year, effective_from FROM rate_tables WHERE id = 'rates_2026'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .expect("rate table row");
        assert_eq!(rates, (2026, "2026-01-01".into()));

        let payslip: (String, i64, i64, String) = conn
            .query_row(
                "SELECT employee_id, tax_year, month, issue_ref FROM payslips WHERE id = 'ps_emp_1_2026_01'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)),
            )
            .expect("payslip row");
        assert_eq!(payslip, ("emp_1".into(), 2026, 1, "ISS-2026-0001".into()));

        let voided: (String, String) = conn
            .query_row(
                "SELECT issue_ref, voided_at FROM voided_payslips",
                [],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .expect("voided row");
        assert_eq!(
            voided,
            ("ISS-2026-0000".into(), "2026-01-29T10:00:00.000Z".into())
        );

        let draft: (String, String, String, i64, i64) = conn
            .query_row(
                "SELECT draft_key, employee_id, updated_at, tax_year, month FROM drafts WHERE id = 'draft_1'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?, row.get(4)?)),
            )
            .expect("draft row");
        assert_eq!(
            draft,
            (
                "emp_1:2026:2".into(),
                "emp_1".into(),
                "2026-02-02T08:15:00.000Z".into(),
                2026,
                2
            )
        );

        let remittance: (i64, i64) = conn
            .query_row(
                "SELECT tax_year, month FROM remittances WHERE id = '2026-01'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .expect("remittance row");
        assert_eq!(remittance, (2026, 1));

        let company_updated: String = conn
            .query_row(
                "SELECT updated_at FROM company_profile WHERE id = 'default'",
                [],
                |row| row.get(0),
            )
            .expect("company row");
        assert_eq!(company_updated, "2026-01-05T09:00:00.000Z");

        let settings_updated: String = conn
            .query_row(
                "SELECT updated_at FROM settings WHERE id = 'default'",
                [],
                |row| row.get(0),
            )
            .expect("settings row");
        assert_eq!(settings_updated, "2026-01-05T09:00:00.000Z");
    }

    #[test]
    fn missing_collections_default_to_empty_and_nulls_are_allowed() {
        let (_dir, db) = open_db("minimal");
        db.save_all(json!({
            "companyProfile": null,
            "settings": null,
            "employees": null
        }))
        .expect("save minimal payload");

        let loaded = db.load_all().expect("load").expect("initialised snapshot");
        assert_eq!(loaded["meta"]["schema_version"], json!("1"));
        assert_eq!(loaded["meta"]["indexeddb_migrated"], json!("false"));
        assert_eq!(loaded["companyProfile"], Value::Null);
        assert_eq!(loaded["settings"], Value::Null);
        for key in [
            "brandAssets",
            "employees",
            "rateTables",
            "payslips",
            "voidedPayslips",
            "drafts",
            "remittances",
            "auditLog",
        ] {
            assert_eq!(loaded[key], json!([]), "{key} should be empty");
        }
    }

    #[test]
    fn indexeddb_migrated_is_preserved_when_omitted() {
        let (_dir, db) = open_db("migrated");
        db.save_all(json!({
            "meta": { "indexeddb_migrated": true },
            "employees": [{ "id": "emp_1", "fullName": "Asha Ramlogan" }]
        }))
        .expect("save migrated flag");

        // Omit meta entirely: the previous "true" must survive.
        db.save_all(json!({
            "employees": [{ "id": "emp_1", "fullName": "Asha Ramlogan" }]
        }))
        .expect("save without meta");
        let loaded = db.load_all().expect("load").expect("initialised");
        assert_eq!(loaded["meta"]["indexeddb_migrated"], json!("true"));

        // Meta without the flag must not reset it either.
        db.save_all(json!({
            "meta": { "other": "value" },
            "employees": []
        }))
        .expect("save meta without flag");
        let loaded = db.load_all().expect("load").expect("initialised");
        assert_eq!(loaded["meta"]["indexeddb_migrated"], json!("true"));
        assert_eq!(loaded["meta"]["other"], json!("value"));

        // Explicit string "false" clears it, and later omissions keep "false".
        db.save_all(json!({
            "meta": { "indexeddb_migrated": "false" },
            "employees": []
        }))
        .expect("save explicit false");
        let loaded = db.load_all().expect("load").expect("initialised");
        assert_eq!(loaded["meta"]["indexeddb_migrated"], json!("false"));

        db.save_all(json!({ "employees": [] }))
            .expect("save without meta again");
        let loaded = db.load_all().expect("load").expect("initialised");
        assert_eq!(loaded["meta"]["indexeddb_migrated"], json!("false"));
    }

    #[test]
    fn invalid_payload_leaves_existing_data_untouched() {
        let (_dir, db) = open_db("rollback");
        db.save_all(sample_payload()).expect("save initial payload");
        let before = db.load_all().expect("load").expect("initialised snapshot");

        let invalid_payloads = [
            ("non-object root", json!(["not", "an", "object"])),
            ("non-object employee", json!({
                "employees": [{ "id": "emp_1", "fullName": "Asha Ramlogan" }, "bad"]
            })),
            ("non-array employees", json!({ "employees": "nope" })),
            ("non-object company", json!({ "companyProfile": 42 })),
            ("non-object settings", json!({ "settings": [] })),
            ("non-object rate table", json!({ "rateTables": [7] })),
            ("non-object audit entry", json!({ "auditLog": [null] })),
            ("non-object meta", json!({ "meta": [] })),
            ("duplicate employee ids", json!({
                "employees": [
                    { "id": "emp_dup", "fullName": "First" },
                    { "id": "emp_dup", "fullName": "Second" }
                ]
            })),
            ("invalid field type mid-save", json!({
                "employees": [{ "id": "emp_1", "fullName": "Asha Ramlogan" }],
                "voidedPayslips": [
                    { "issueRef": "ISS-1" },
                    { "issueRef": "ISS-1" }
                ]
            })),
        ];

        for (label, payload) in invalid_payloads {
            let result = db.save_all(payload);
            assert!(result.is_err(), "expected error for case: {label}");
            let after = db.load_all().expect("load").expect("initialised snapshot");
            assert_eq!(before, after, "data changed after failed save: {label}");
        }
    }

    #[test]
    fn info_reports_missing_and_present_file() {
        let (_dir, db) = open_db("info");
        let expected_path = db.path.to_string_lossy().into_owned();

        let info = db.info().expect("info");
        assert_eq!(info.path, expected_path);
        assert!(info.exists);
        assert!(info.size_bytes > 0);
        let serialized = serde_json::to_value(&info).expect("serialize info");
        assert_eq!(
            serialized.get("path"),
            Some(&Value::String(expected_path.clone()))
        );
        assert!(serialized.get("sizeBytes").is_some());
        assert!(serialized.get("exists").is_some());

        fs::remove_file(&db.path).expect("remove sqlite file");
        let _ = fs::remove_file(db.path.with_extension("sqlite-wal"));
        let _ = fs::remove_file(db.path.with_extension("sqlite-shm"));

        let missing = db.info().expect("info for missing file");
        assert_eq!(missing.path, expected_path);
        assert!(!missing.exists);
        assert_eq!(missing.size_bytes, 0);
    }
}
