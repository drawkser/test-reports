/** DRAFT. Same params and row type as ledger-quick-summary; only the SQL differs (no per-day grouping). */
import { quickSummaryQuery } from '../ledger-quick-summary/query';
import sql from './query.sql';

export const query = quickSummaryQuery(sql);
