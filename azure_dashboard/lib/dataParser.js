import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import xlsx from 'xlsx';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class DataParser {
  constructor(configPath) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    this.columnMappings = config.columnMappings;
    this.unitConversions = config.unitConversions;
  }

  /**
   * Parse CSV file and return structured data
   */
  async parseCSV(filePath) {
    return new Promise((resolve, reject) => {
      const results = [];
      const stream = fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => {
          const cleaned = this.cleanRow(data);
          if (cleaned) results.push(cleaned);
        })
        .on('end', () => resolve(results))
        .on('error', reject);
    });
  }

  /**
   * Parse Excel file and return structured data
   */
  parseExcel(filePath) {
    const workbook = xlsx.readFile(filePath);
    const allData = [];

    workbook.SheetNames.forEach(sheetName => {
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet);

      jsonData.forEach(row => {
        const cleaned = this.cleanRow(row);
        if (cleaned) {
          cleaned._sheet = sheetName;
          allData.push(cleaned);
        }
      });
    });

    return allData;
  }

  /**
   * Clean and normalize a data row
   */
  cleanRow(row) {
    const cleaned = {};
    let hasData = false;

    // Normalize column names and map to standard fields
    for (const [key, value] of Object.entries(row)) {
      if (value === null || value === undefined || value === '') continue;

      const normalizedKey = key.toLowerCase().trim().replace(/\s+/g, '_');
      const mappedKey = this.mapColumn(normalizedKey);

      // Convert duration values to milliseconds
      if (mappedKey === 'duration') {
        cleaned[mappedKey] = this.convertToMilliseconds(value, key);
      } else if (mappedKey === 'cpu' || mappedKey === 'memory') {
        // Ensure percentage values are normalized
        cleaned[mappedKey] = this.normalizePercentage(value);
      } else {
        cleaned[mappedKey] = value;
      }

      // Keep original key as well for reference
      if (mappedKey !== normalizedKey) {
        cleaned[`_original_${normalizedKey}`] = value;
      }

      hasData = true;
    }

    return hasData ? cleaned : null;
  }

  /**
   * Map column name to standard field name
   */
  mapColumn(columnName) {
    for (const [standardName, variants] of Object.entries(this.columnMappings)) {
      if (variants.some(v => columnName.includes(v.toLowerCase()))) {
        return standardName;
      }
    }
    return columnName;
  }

  /**
   * Convert various time units to milliseconds
   */
  convertToMilliseconds(value, columnName) {
    let numValue = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]/g, '')) : value;

    if (isNaN(numValue)) return null;

    const lowerColName = columnName.toLowerCase();

    // Check for unit indicators in column name or value
    if (lowerColName.includes('sec') && !lowerColName.includes('msec') && !lowerColName.includes('ms')) {
      return numValue * this.unitConversions.sec_to_msec;
    } else if (lowerColName.includes('min')) {
      return numValue * this.unitConversions.min_to_msec;
    } else if (lowerColName.includes('ms') || lowerColName.includes('msec')) {
      return numValue;
    }

    // Default: assume milliseconds if duration is reasonable
    // If value is very small (< 10), likely seconds
    if (numValue < 10 && numValue > 0) {
      return numValue * this.unitConversions.sec_to_msec;
    }

    return numValue;
  }

  /**
   * Normalize percentage values to 0-100 range
   */
  normalizePercentage(value) {
    let numValue = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]/g, '')) : value;

    if (isNaN(numValue)) return null;

    // If value is between 0-1, convert to percentage
    if (numValue >= 0 && numValue <= 1) {
      return numValue * 100;
    }

    return numValue;
  }

  /**
   * Parse all files in a directory
   */
  async parseDirectory(dirPath) {
    const files = fs.readdirSync(dirPath);
    const allData = [];
    const metadata = {
      filesProcessed: 0,
      totalRecords: 0,
      filesList: []
    };

    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      const filePath = path.join(dirPath, file);

      try {
        let data = [];

        if (ext === '.csv') {
          data = await this.parseCSV(filePath);
        } else if (ext === '.xlsx' || ext === '.xls') {
          data = this.parseExcel(filePath);
        } else {
          continue; // Skip non-CSV/Excel files
        }

        data.forEach(row => {
          row._sourceFile = file;
          allData.push(row);
        });

        metadata.filesProcessed++;
        metadata.totalRecords += data.length;
        metadata.filesList.push({
          name: file,
          records: data.length,
          type: ext
        });

      } catch (error) {
        console.error(`Error parsing ${file}:`, error.message);
      }
    }

    return { data: allData, metadata };
  }

  /**
   * Get column statistics for data validation
   */
  getColumnStatistics(data) {
    const stats = {};

    if (data.length === 0) return stats;

    const columns = Object.keys(data[0]);

    columns.forEach(col => {
      const values = data.map(row => row[col]).filter(v => v !== null && v !== undefined);
      const numericValues = values.filter(v => !isNaN(parseFloat(v))).map(v => parseFloat(v));

      stats[col] = {
        total: values.length,
        nullCount: data.length - values.length,
        unique: new Set(values).size,
        dataType: numericValues.length > values.length * 0.8 ? 'numeric' : 'string'
      };

      if (stats[col].dataType === 'numeric' && numericValues.length > 0) {
        stats[col].min = Math.min(...numericValues);
        stats[col].max = Math.max(...numericValues);
        stats[col].avg = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
      }
    });

    return stats;
  }
}

export default DataParser;
