import path from "node:path";

export const LEGACY_BACKUP_DIR =
  process.env.LEGACY_BACKUP_DIR || "C:/projects/vidhividhan/local-setup-nov22-2026";

export const LEGACY_SQL_GZ_PATH = path.join(
  LEGACY_BACKUP_DIR,
  "_analysis",
  "20261121115807-dump.sql.gz"
);

export const LEGACY_ARCHIVE_ZIP_PATH = path.join(
  LEGACY_BACKUP_DIR,
  "vv_Pre_VPS_2026_11_21_7f1b18775dfad8e42546_20261121115807_archive.zip"
);

export const WP_TABLE_PREFIX = "vv_";
