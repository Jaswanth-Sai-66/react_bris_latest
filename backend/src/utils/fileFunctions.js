/**
 * Text file read/write utilities.
 * Ports .NET clsReadWriteFunctionsTxt.cs to Node.js (async, fs.promises-based).
 *
 * All functions operate on delimited text files (e.g., `~` or `` ` ``).
 * Used by BRIS for reading/writing route, slogan, and board settings data.
 */

import fs from 'fs/promises';

// ─── CheckDataExists ───
/**
 * Check whether `data` exists as the first field (or whole line) in a delimited file.
 * Returns { found: boolean, lineNo: number }.
 */
async function checkDataExists(data, filepath, delimiter) {
  try {
    const content = await fs.readFile(filepath, 'utf-8');
    const lines = content.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      let field;
      if (delimiter) {
        const parts = line.split(delimiter);
        field = parts[0];
      } else {
        field = line;
      }

      if (data.toUpperCase() === field.toUpperCase()) {
        return { found: true, lineNo: i };
      }
    }
  } catch {
    // File not found or read error
  }
  return { found: false, lineNo: 0 };
}

// ─── ReadDataExistsBoardSettings ───
/**
 * Read the first line from a delimited file that matches the given board_type
 * and default_settings (columns 60 and 20).
 * Returns the matching line string, or "" if not found.
 */
async function readDataExistsBoardSettings(filepath, delimiter, boardType, defaultSettings) {
  try {
    const content = await fs.readFile(filepath, 'utf-8');
    const lines = content.split(/\r?\n/);

    const delim = delimiter || '`';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue;

      const parts = line.split(delim);
      if (parts.length > 60) {
        const bt = parseInt(parts[60].trim(), 10);
        const ds = parseInt(parts[20].trim(), 10);
        if (bt === boardType && ds === defaultSettings) {
          return line;
        }
      }
    }
  } catch {
    // File not found or read error
  }
  return '';
}

// ─── CheckDataExistsBoardSettings ───
/**
 * Check whether any line in a delimited file matches the given board_type
 * and default_settings (columns 60 and 20).
 * Returns boolean.
 */
async function checkDataExistsBoardSettings(filepath, delimiter, boardType, defaultSettings) {
  try {
    const content = await fs.readFile(filepath, 'utf-8');
    const lines = content.split(/\r?\n/);

    const delim = delimiter || '`';

    for (const line of lines) {
      if (!line.trim()) continue;

      const parts = line.split(delim);
      if (parts.length > 60) {
        const bt = parseInt(parts[60].trim(), 10);
        const ds = parseInt(parts[20].trim(), 10);
        if (bt === boardType && ds === defaultSettings) {
          return true;
        }
      }
    }
  } catch {
    // File not found or read error
  }
  return false;
}

// ─── InsertData ───
/**
 * If `data` key already exists in column 0 of the file, replace that line
 * with `finalDataInsert`. Otherwise append `finalDataInsert` to the end.
 * Returns 1 on success, 0 on failure.
 */
async function insertData(data, filepath, delimiter, finalDataInsert) {
  try {
    const lines = [];
    let found = false;

    try {
      const content = await fs.readFile(filepath, 'utf-8');
      const allLines = content.split(/\r?\n/);

      const delim = delimiter || '`';

      for (const line of allLines) {
        if (!line.trim()) continue;

        const parts = line.split(delim);
        if (parts.length > 0 && data.toUpperCase() === parts[0].toUpperCase()) {
          lines.push(finalDataInsert);
          found = true;
        } else {
          lines.push(line);
        }
      }
    } catch {
      // File doesn't exist yet
    }

    if (!found) {
      lines.push(finalDataInsert);
    }

    await fs.writeFile(filepath, lines.join('\n'), 'utf-8');
    return 1;
  } catch {
    return 0;
  }
}

// ─── AppendData ───
/**
 * Append `data` as a new line to a file. Creates the file if it doesn't exist.
 * Returns true on success.
 */
async function appendData(data, filepath) {
  try {
    await fs.appendFile(filepath, data + '\n');
    return true;
  } catch {
    return false;
  }
}

// ─── DeleteWriteData ───
/**
 * Delete existing file and write `data` as the sole content.
 * Returns true on success.
 */
async function deleteWriteData(data, filepath) {
  try {
    try {
      await fs.unlink(filepath);
    } catch {
      // File doesn't exist, ignore
    }
    await fs.writeFile(filepath, data + '\n', 'utf-8');
    return true;
  } catch {
    return false;
  }
}

// ─── ReadDataWithoutDelimitter ───
/**
 * Read the first non-empty line from a file (no delimiter parsing).
 * Returns the line string, or "" if not found.
 */
async function readDataWithoutDelimitter(filepath) {
  try {
    const content = await fs.readFile(filepath, 'utf-8');
    const lines = content.split(/\r?\n/);

    for (const line of lines) {
      if (line.trim()) return line;
    }
  } catch {
    // File not found or read error
  }
  return '';
}

// ─── ReadData ───
/**
 * Find the line in a delimited file whose first field matches `data`.
 * Returns the full matching line, or "" if not found.
 */
async function readData(data, filepath, delimiter) {
  try {
    const content = await fs.readFile(filepath, 'utf-8');
    const lines = content.split(/\r?\n/);

    const delim = delimiter || '`';

    for (const line of lines) {
      if (!line.trim()) continue;

      const parts = line.split(delim);
      if (parts.length > 0 && data.toUpperCase() === parts[0].toUpperCase()) {
        return line;
      }
    }
  } catch {
    // File not found or read error
  }
  return '';
}

// ─── ReadAllData ───
/**
 * Read all lines from a file.
 * Returns { data: string[], count: number }.
 */
async function readAllData(filepath) {
  try {
    const content = await fs.readFile(filepath, 'utf-8');
    const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
    return { data: lines, count: lines.length };
  } catch {
    return { data: [], count: 0 };
  }
}

// ─── DeleteLine ───
/**
 * Remove the line at the given 0-based index from a file.
 * No-op if `lineIndex` is out of range.
 */
async function deleteLine(filepath, lineIndex) {
  try {
    const content = await fs.readFile(filepath, 'utf-8');
    const lines = content.split(/\r?\n/);

    if (lineIndex >= lines.length) return;

    lines.splice(lineIndex, 1);
    await fs.writeFile(filepath, lines.join('\n'), 'utf-8');
  } catch {
    // File not found or write error
  }
}

export {
  checkDataExists,
  readDataExistsBoardSettings,
  checkDataExistsBoardSettings,
  insertData,
  appendData,
  deleteWriteData,
  readDataWithoutDelimitter,
  readData,
  readAllData,
  deleteLine,
};