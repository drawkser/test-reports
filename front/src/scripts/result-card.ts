import { inlineUrl, type GeneratedReport, type ReportDefinition } from "../lib/api";
import { h, icon, nextId } from "../lib/dom";
import { copyButton } from "../lib/feedback";
import { formatDateTime, formatNumber, formatParams, parseTimestamp } from "../lib/format";

interface ResultCardOptions {
	/** "generated" shows a success banner; "retrieved" shows the report title as the heading. */
	variant: "generated" | "retrieved";
	definition?: ReportDefinition;
	previewOpen?: boolean;
}

export function downloadLink(
	url: string | null,
	format: "PDF" | "CSV",
	options: { size?: "sm"; primary?: boolean; context?: string } = {},
): HTMLElement {
	const classes = ["btn", options.primary ? "btn--primary" : "btn--secondary", options.size === "sm" ? "btn--sm" : ""]
		.filter(Boolean)
		.join(" ");
	const text = options.size === "sm" ? format : `Download ${format}`;
	if (!url) {
		return h(
			"span",
			{ class: `${classes} is-disabled`, "aria-disabled": "true", title: `${format} is not available for this report` },
			icon("download", 16),
			text,
		);
	}
	return h(
		"a",
		{
			class: classes,
			href: url,
			download: true,
			"aria-label": options.context ? `Download ${format} — ${options.context}` : null,
		},
		icon("download", 16),
		text,
	);
}

/** Summary, File ID, downloads and PDF preview for one generated report. */
export function createResultCard(report: GeneratedReport, options: ResultCardOptions): HTMLElement {
	const { variant, definition } = options;
	const generated = parseTimestamp(report.created_at);
	const paramsText = formatParams(report.params, definition?.params);
	const headingId = nextId("result-title");

	const head =
		variant === "generated"
			? h(
					"header",
					{ class: "result__head" },
					h("span", { class: "result__badge" }, icon("check", 18)),
					h(
						"div",
						null,
						h("h2", { class: "result__title", id: headingId }, "Report generated"),
						h("p", { class: "result__sub" }, `${report.report.title} · ${paramsText}`),
					),
				)
			: h(
					"header",
					{ class: "result__head" },
					h("span", { class: "result__badge result__badge--neutral" }, icon("file", 18)),
					h(
						"div",
						null,
						h("h2", { class: "result__title", id: headingId }, report.report.title),
						h("p", { class: "result__sub" }, "Previously generated report"),
					),
				);

	const details = h(
		"dl",
		{ class: "meta" },
		h("div", null, h("dt", null, "Report"), h("dd", null, report.report.title)),
		h("div", null, h("dt", null, "Parameters"), h("dd", null, paramsText)),
		h(
			"div",
			null,
			h("dt", null, "Generated"),
			h("dd", null, h("time", { datetime: generated?.toISOString() ?? null }, formatDateTime(report.created_at))),
		),
	);

	const stats = report.summary
		? h(
				"dl",
				{ class: "stats", "aria-label": "Report summary" },
				h("div", { class: "stat" }, h("dt", null, "Rows"), h("dd", null, formatNumber(report.summary.rows))),
				...report.summary.totals.map((t) => h("div", { class: "stat" }, h("dt", null, t.label), h("dd", null, t.value))),
			)
		: null;

	const idValueId = nextId("file-id");
	const idValue = h("code", { class: "fileid__value", id: idValueId }, report.file_id);
	const fileId = h(
		"div",
		{ class: "fileid" },
		h("div", { class: "fileid__label", id: `${idValueId}-label` }, "File ID"),
		h(
			"div",
			{ class: "fileid__row", role: "group", "aria-labelledby": `${idValueId}-label` },
			idValue,
			copyButton(report.file_id, {
				label: "Copy ID",
				ariaLabel: "Copy File ID to clipboard",
				class: "btn btn--secondary",
				fallbackTarget: () => idValue,
			}),
		),
		h(
			"p",
			{ class: "help" },
			"Save this ID. You can use it later under ",
			h("a", { href: "#/retrieve" }, "Retrieve a report"),
			" to download the same files again without regenerating.",
		),
	);

	const actions = h(
		"div",
		{ class: "result__actions" },
		downloadLink(report.files.pdf, "PDF", { primary: true }),
		downloadLink(report.files.csv, "CSV"),
	);

	const card = h(
		"article",
		{ class: "card result", "aria-labelledby": headingId },
		head,
		variant === "retrieved" ? details : null,
		stats,
		fileId,
		actions,
		report.files.pdf ? createPreview(report.files.pdf, report.report.title, options.previewOpen ?? false) : null,
		variant === "generated" ? details : null,
	);
	return card;
}

/** Below this width the embedded viewer is too cramped; the PDF opens in its own tab instead. */
const COMPACT_QUERY = "(max-width: 760px)";

function createPreview(pdfUrl: string, title: string, open: boolean): HTMLElement {
	const frameId = nextId("preview");
	const state = h("span", { class: "preview__state" });
	const toggle = h(
		"button",
		{ type: "button", class: "preview__toggle", "aria-expanded": "false", "aria-controls": frameId },
		icon("chevron", 16),
		h("span", null, "PDF preview"),
		state,
	);
	const frame = h("div", { class: "preview__frame", id: frameId, hidden: true });
	const openTab = h(
		"a",
		{ class: "preview__open", href: inlineUrl(pdfUrl), target: "_blank", rel: "noopener", "aria-label": `Open PDF in a new tab: ${title}` },
		icon("external", 16),
		"Open PDF",
	);

	const setOpen = (next: boolean) => {
		toggle.setAttribute("aria-expanded", String(next));
		frame.hidden = !next;
		state.textContent = next ? "Hide" : "Show";
		// The PDF is only requested once the preview is first opened.
		if (next && !frame.firstChild) {
			frame.appendChild(h("iframe", { src: inlineUrl(pdfUrl), title: `PDF preview: ${title}`, loading: "lazy" }));
		}
	};
	toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
	// On small screens the preview stays collapsed (CSS shows only the "Open PDF" button).
	setOpen(open && !window.matchMedia(COMPACT_QUERY).matches);

	return h("section", { class: "preview" }, h("div", { class: "preview__bar" }, toggle, openTab), frame);
}
