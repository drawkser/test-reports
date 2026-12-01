// Report SQL files (reports/*/query.sql) are bundled by Wrangler as Text modules (default rule for **/*.sql).
// worker-configuration.d.ts declares the same; this keeps the import typed if that file is regenerated differently.
declare module "*.sql" {
	const sql: string;
	export default sql;
}
