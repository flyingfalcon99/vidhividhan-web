import fs from "node:fs";
import zlib from "node:zlib";
import readline from "node:readline";

export type SqlValue = string | number | null;

/**
 * Parses a MySQL `VALUES (...),(...)` string into an array of row value arrays,
 * properly respecting single-quoted strings, backslash escapes, and `NULL` tokens.
 */
export function parseMySqlValuesClause(valuesSql: string): SqlValue[][] {
  const rows: SqlValue[][] = [];
  let i = 0;
  const len = valuesSql.length;

  while (i < len) {
    // Advance to next '('
    while (i < len && valuesSql[i] !== "(") i++;
    if (i >= len) break;
    i++; // consume '('

    const row: SqlValue[] = [];
    while (i < len) {
      while (i < len && (valuesSql[i] === " " || valuesSql[i] === "\t")) i++;

      if (valuesSql[i] === ")") {
        i++;
        break;
      }

      if (valuesSql[i] === "'") {
        i++; // consume opening quote
        let str = "";
        while (i < len) {
          const ch = valuesSql[i];
          if (ch === "\\" && i + 1 < len) {
            const next = valuesSql[i + 1];
            if (next === "n") str += "\n";
            else if (next === "r") str += "\r";
            else if (next === "t") str += "\t";
            else str += next;
            i += 2;
            continue;
          }
          if (ch === "'" && valuesSql[i + 1] === "'") {
            str += "'";
            i += 2;
            continue;
          }
          if (ch === "'") {
            i++; // consume closing quote
            break;
          }
          str += ch;
          i++;
        }
        row.push(str);
      } else {
        let token = "";
        while (i < len && valuesSql[i] !== "," && valuesSql[i] !== ")") {
          token += valuesSql[i];
          i++;
        }
        const trimmed = token.trim();
        if (trimmed.toUpperCase() === "NULL") {
          row.push(null);
        } else if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
          row.push(Number(trimmed));
        } else {
          row.push(trimmed);
        }
      }

      while (i < len && (valuesSql[i] === " " || valuesSql[i] === "\t")) i++;
      if (valuesSql[i] === ",") {
        i++;
      } else if (valuesSql[i] === ")") {
        i++;
        break;
      }
    }

    rows.push(row);
  }

  return rows;
}

export interface ParsedWpDumpSummary {
  posts: Array<{
    id: number;
    postType: string;
    postStatus: string;
    postTitle: string;
    postName: string;
    postExcerpt: string;
    postContent: string;
    postDate: string;
    guid: string;
    mimeType: string;
  }>;
  snippets: Array<{
    id: number;
    name: string;
    scope: string;
    active: number;
    modified: string;
  }>;
  terms: Array<{ termId: number; name: string; slug: string }>;
  taxonomies: Array<{ termTaxonomyId: number; termId: number; taxonomy: string }>;
  postMetaPrices: Map<number, { price?: string; regularPrice?: string; sku?: string; attachedFile?: string }>;
}

/**
 * Streams a gzipped WordPress SQL dump line-by-line and extracts only the target tables
 * (`vv_posts`, `vv_postmeta`, `vv_terms`, `vv_term_taxonomy`, `vv_snippets`).
 */
export async function parseWpSqlGzDump(
  sqlGzPath: string,
  tablePrefix = "vv_"
): Promise<ParsedWpDumpSummary> {
  const posts: ParsedWpDumpSummary["posts"] = [];
  const snippets: ParsedWpDumpSummary["snippets"] = [];
  const terms: ParsedWpDumpSummary["terms"] = [];
  const taxonomies: ParsedWpDumpSummary["taxonomies"] = [];
  const postMetaPrices = new Map<
    number,
    { price?: string; regularPrice?: string; sku?: string; attachedFile?: string }
  >();

  const targetTables = new Set([
    `${tablePrefix}posts`,
    `${tablePrefix}postmeta`,
    `${tablePrefix}terms`,
    `${tablePrefix}term_taxonomy`,
    `${tablePrefix}snippets`,
  ]);

  const stream = fs.createReadStream(sqlGzPath).pipe(zlib.createGunzip());
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  const insertRegex = /^INSERT\s+(?:IGNORE\s+)?INTO\s+`([^`]+)`(?:\s*\([^)]*\))?\s+VALUES\s+/i;

  for await (const line of rl) {
    const match = insertRegex.exec(line);
    if (!match) continue;
    const tableName = match[1] ?? "";
    if (!targetTables.has(tableName)) continue;

    const valuesPart = line.slice(match[0].length).replace(/;\s*$/, "");
    const rows = parseMySqlValuesClause(valuesPart);

    if (tableName === `${tablePrefix}posts`) {
      for (const r of rows) {
        const postType = String(r[20] ?? "");
        const postStatus = String(r[7] ?? "");
        if (
          postType === "product" ||
          postType === "post" ||
          postType === "attachment"
        ) {
          posts.push({
            id: Number(r[0] ?? 0),
            postDate: String(r[2] ?? ""),
            postContent: String(r[4] ?? ""),
            postTitle: String(r[5] ?? ""),
            postExcerpt: String(r[6] ?? ""),
            postStatus,
            postName: String(r[11] ?? ""),
            guid: String(r[18] ?? ""),
            postType,
            mimeType: String(r[21] ?? ""),
          });
        }
      }
    } else if (tableName === `${tablePrefix}postmeta`) {
      for (const r of rows) {
        const postId = Number(r[1] ?? 0);
        const key = String(r[2] ?? "");
        const val = r[3] !== null && r[3] !== undefined ? String(r[3]) : "";
        if (
          key === "_price" ||
          key === "_regular_price" ||
          key === "_sku" ||
          key === "_wp_attached_file"
        ) {
          const entry = postMetaPrices.get(postId) ?? {};
          if (key === "_price") entry.price = val;
          else if (key === "_regular_price") entry.regularPrice = val;
          else if (key === "_sku") entry.sku = val;
          else if (key === "_wp_attached_file") entry.attachedFile = val;
          postMetaPrices.set(postId, entry);
        }
      }
    } else if (tableName === `${tablePrefix}terms`) {
      for (const r of rows) {
        terms.push({
          termId: Number(r[0] ?? 0),
          name: String(r[1] ?? ""),
          slug: String(r[2] ?? ""),
        });
      }
    } else if (tableName === `${tablePrefix}term_taxonomy`) {
      for (const r of rows) {
        taxonomies.push({
          termTaxonomyId: Number(r[0] ?? 0),
          termId: Number(r[1] ?? 0),
          taxonomy: String(r[2] ?? ""),
        });
      }
    } else if (tableName === `${tablePrefix}snippets`) {
      for (const r of rows) {
        snippets.push({
          id: Number(r[0] ?? 0),
          name: String(r[1] ?? ""),
          scope: String(r[5] ?? ""),
          active: Number(r[8] ?? 0),
          modified: String(r[9] ?? ""),
        });
      }
    }
  }

  return { posts, snippets, terms, taxonomies, postMetaPrices };
}
