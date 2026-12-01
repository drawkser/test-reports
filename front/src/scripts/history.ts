import { ApiError, getHistory, type GeneratedReport, type ReportDefinition } from "../lib/api";
import { byId, h, icon } from "../lib/dom";
import { copyButton } from "../lib/feedback";
import { formatDateTime, formatNumber, formatParams, parseTimestamp, truncateId } from "../lib/format";
import { downloadLink } from "./result-card";

const LIMIT = 20;
const COLUMNS = 6;

export interface HistoryController {
	/** Reloads the table; `highlightFileId` briefly marks the newly generated row. */
	refresh(highlightFileId?: string): Promise<void>;
	/** Re-renders rows once catalog labels become available. */
	rerender(): void;
}

export function initHistory(getDefinition: (id: string) => ReportDefinition | undefined): HistoryController {
	const body = byId<HTMLTableSectionElement>("history-body");
	const status = byId("history-status");
	const refreshBtn = byId<HTMLButtonElement>("history-refresh");
	let items: GeneratedReport[] | null = null;
	let requestSeq = 0;

	const messageRow = (...children: (Node | string)[]) =>
		h("tr", { class: "table__message" }, h("td", { colspan: COLUMNS }, h("div", { class: "table__message-inner" }, ...children)));

	const skeleton = () => {
		body.replaceChildren(
			...Array.from({ length: 4 }, () =>
				h("tr", { "aria-hidden": "true" }, ...Array.from({ length: COLUMNS }, () => h("td", null, h("span", { class: "skeleton" })))),
			),
		);
	};

	const render = (highlight?: string) => {
		if (!items) return;
		if (items.length === 0) {
			body.replaceChildren(messageRow("No reports have been generated yet. Reports you generate will appear here."));
			return;
		}
		body.replaceChildren(...items.map((item) => row(item, item.file_id === highlight)));
	};

	const row = (item: GeneratedReport, highlight: boolean) => {
		const def = getDefinition(item.report.id);
		const generated = parseTimestamp(item.created_at);
		const idText = h("span", { class: "idcell__value", title: item.file_id }, truncateId(item.file_id));
		const context = `${item.report.title}, ${formatDateTime(item.created_at)}`;

		return h(
			"tr",
			{ class: highlight ? "is-new" : null },
			h(
				"th",
				{ scope: "row", class: "table__title" },
				def ? h("a", { href: `#/reports/${encodeURIComponent(def.id)}` }, item.report.title) : item.report.title,
			),
			h("td", { "data-label": "Parameters" }, formatParams(item.params, def?.params)),
			h("td", { class: "nowrap", "data-label": "Generated" }, h("time", { datetime: generated?.toISOString() ?? null }, formatDateTime(item.created_at))),
			h("td", { class: "num", "data-label": "Rows" }, item.summary ? formatNumber(item.summary.rows) : "—"),
			h(
				"td",
				{ "data-label": "File ID" },
				h(
					"div",
					{ class: "idcell" },
					idText,
					copyButton(item.file_id, {
						ariaLabel: `Copy File ID ${item.file_id}`,
						class: "icon-btn icon-btn--sm",
						fallbackTarget: () => {
							idText.textContent = item.file_id;
							idText.classList.add("is-full");
							return idText;
						},
					}),
				),
			),
			h(
				"td",
				{ class: "table__actions-cell" },
				h(
					"div",
					{ class: "table__actions" },
					item.files.pdf ? downloadLink(item.files.pdf, "PDF", { size: "sm", context }) : null,
					item.files.csv ? downloadLink(item.files.csv, "CSV", { size: "sm", context }) : null,
					h(
						"a",
						{ class: "btn btn--ghost btn--sm", href: `#/retrieve/${encodeURIComponent(item.file_id)}`, "aria-label": `View details — ${context}` },
						"Details",
					),
				),
			),
		);
	};

	const refresh = async (highlightFileId?: string) => {
		const seq = ++requestSeq;
		refreshBtn.classList.add("is-loading");
		refreshBtn.setAttribute("aria-disabled", "true");
		if (!items) skeleton();
		try {
			const next = await getHistory(LIMIT);
			if (seq !== requestSeq) return;
			items = next;
			render(highlightFileId);
			status.textContent = `Recent reports updated. ${items.length} shown.`;
		} catch (err) {
			if (seq !== requestSeq) return;
			const message = err instanceof ApiError ? err.message : "Recent reports could not be loaded.";
			items = null;
			body.replaceChildren(
				messageRow(
					h("span", { class: "table__error" }, icon("alert", 16), `Recent reports could not be loaded. ${message}`),
					h("button", { type: "button", class: "btn btn--secondary btn--sm", onclick: () => void refresh() }, "Try again"),
				),
			);
			status.textContent = "Recent reports could not be loaded.";
		} finally {
			if (seq === requestSeq) {
				refreshBtn.classList.remove("is-loading");
				refreshBtn.removeAttribute("aria-disabled");
			}
		}
	};

	refreshBtn.addEventListener("click", () => {
		if (refreshBtn.getAttribute("aria-disabled") !== "true") void refresh();
	});

	return { refresh, rerender: () => render() };
}
