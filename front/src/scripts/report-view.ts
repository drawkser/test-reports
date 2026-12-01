import {
	ApiError,
	generateReport,
	isAvailable,
	type GeneratedReport,
	type ParamDef,
	type ReportDefinition,
} from "../lib/api";
import { focusElement, h, icon, nextId, scrollToElement } from "../lib/dom";
import { toast } from "../lib/feedback";
import { findRange, parseIsoDate, toIsoDate } from "../lib/format";
import { createResultCard } from "./result-card";

type Control = HTMLInputElement | HTMLSelectElement;

interface Field {
	def: ParamDef;
	control: Control;
	error: HTMLElement;
	wrap: HTMLElement;
}

interface Preset {
	label: string;
	range: () => [Date, Date];
}

const day = (offset = 0) => {
	const d = new Date();
	d.setHours(0, 0, 0, 0);
	d.setDate(d.getDate() + offset);
	return d;
};

const RANGE_PRESETS: Preset[] = [
	{ label: "Today", range: () => [day(), day()] },
	{ label: "Yesterday", range: () => [day(-1), day(-1)] },
	{ label: "This month", range: () => [new Date(day().getFullYear(), day().getMonth(), 1), day()] },
	{
		label: "Last month",
		range: () => [new Date(day().getFullYear(), day().getMonth() - 1, 1), new Date(day().getFullYear(), day().getMonth(), 0)],
	},
	{ label: "Year to date", range: () => [new Date(day().getFullYear(), 0, 1), day()] },
];

export function reportHeader(def: ReportDefinition): HTMLElement {
	const available = isAvailable(def);
	return h(
		"header",
		{ class: "page-head" },
		h("p", { class: "eyebrow" }, def.category),
		h(
			"div",
			{ class: "page-head__title" },
			h("h1", null, def.title),
			available ? null : h("span", { class: "badge badge--muted" }, "Not yet available"),
		),
		def.description ? h("p", { class: "lead" }, def.description) : null,
		def.legacyName
			? h(
					"p",
					{ class: "legacy" },
					h("span", { class: "legacy__label" }, "CCS Workstation"),
					h("span", { class: "legacy__name" }, def.legacyName),
				)
			: null,
	);
}

/** Builds the full view for one catalog entry: header, parameter form and result area. */
export function createReportView(
	def: ReportDefinition,
	callbacks: { onGenerated: (report: GeneratedReport) => void },
): HTMLElement {
	const root = h("div", { class: "report-view" }, reportHeader(def));

	if (!isAvailable(def)) {
		const blockers = def.blockers;
		const procedures = blockers?.storedProcedures ?? [];
		const missing = blockers?.missingInNxt ?? [];
		const sources = blockers?.legacySources ?? [];
		const chipList = (label: string, items: string[], mono: boolean) =>
			items.length
				? h(
						"div",
						{ class: "why__group" },
						h("h4", { class: "why__label" }, label),
						h("ul", { class: "why__chips" }, ...items.map((text) => h("li", { class: `tag${mono ? " tag--mono" : ""}` }, text))),
					)
				: null;

		root.appendChild(
			h(
				"section",
				{ class: "card why", "aria-labelledby": `why-${def.id}` },
				h(
					"div",
					{ class: "why__head" },
					h("span", { class: "why__icon" }, icon("info", 20)),
					h(
						"div",
						null,
						h("p", { class: "why__eyebrow", id: `why-${def.id}` }, "Why it's not available"),
						h("h2", { class: "why__reason" }, def.unavailableReason || "This report is not yet available"),
					),
				),
				procedures.length || missing.length
					? h(
							"div",
							{ class: "why__section" },
							h("h3", { class: "why__heading" }, "What's needed"),
							chipList("Requires stored procedures", procedures, true),
							chipList("Missing in NXT", missing, false),
						)
					: null,
				blockers?.details
					? h("div", { class: "why__section" }, h("h3", { class: "why__heading" }, "Details"), h("p", { class: "why__details" }, blockers.details))
					: null,
				sources.length
					? h(
							"div",
							{ class: "why__section" },
							h("h3", { class: "why__heading" }, "Legacy source"),
							h("ul", { class: "why__chips" }, ...sources.map((text) => h("li", { class: "tag tag--mono" }, text))),
						)
					: null,
			),
		);
		return root;
	}

	const formId = nextId("report-form");
	const fields: Field[] = def.params.map((p) => buildField(p, formId));
	const byName = new Map(fields.map((f) => [f.def.name, f]));
	const dateNames = fields.filter((f) => f.def.type === "date").map((f) => f.def.name);
	const range = findRange(dateNames);

	// Sensible starting point for a daily report: required dates default to today.
	for (const f of fields) {
		if (f.def.type === "date" && f.def.required) f.control.value = toIsoDate(day());
	}

	const presetButtons: { preset: Preset; button: HTMLButtonElement }[] = [];
	const syncPresets = () => {
		if (!range) return;
		const from = byName.get(range.from)!.control.value;
		const to = byName.get(range.to)!.control.value;
		// Only the first matching preset is marked (e.g. on the 1st, "Today" also equals "This month").
		let matched = false;
		for (const { preset, button } of presetButtons) {
			const [a, b] = preset.range();
			const isMatch = !matched && toIsoDate(a) === from && toIsoDate(b) === to;
			matched ||= isMatch;
			button.setAttribute("aria-pressed", String(isMatch));
		}
	};

	let presets: HTMLElement | null = null;
	if (range) {
		presets = h("div", { class: "presets", role: "group", "aria-label": "Quick date ranges" }, h("span", { class: "presets__label" }, "Quick range"));
		for (const preset of RANGE_PRESETS) {
			const button = h("button", { type: "button", class: "chip", "aria-pressed": "false" }, preset.label);
			button.addEventListener("click", () => {
				const [a, b] = preset.range();
				byName.get(range.from)!.control.value = toIsoDate(a);
				byName.get(range.to)!.control.value = toIsoDate(b);
				clearError(byName.get(range.from)!);
				clearError(byName.get(range.to)!);
				syncPresets();
			});
			presetButtons.push({ preset, button });
			presets.appendChild(button);
		}
	}

	const formError = h("div", { class: "alert alert--error", role: "alert", hidden: true });
	const progress = h("p", { class: "form__progress", role: "status" });
	const submitLabel = h("span", null, "Generate report");
	const submit = h("button", { type: "submit", class: "btn btn--primary btn--lg" }, h("span", { class: "spinner", "aria-hidden": "true" }), submitLabel);
	const fieldset = h(
		"fieldset",
		{ class: "form__fields" },
		h("legend", { class: "sr-only" }, "Report parameters"),
		presets,
		fields.length
			? h("div", { class: "field-grid" }, ...fields.map((f) => f.wrap))
			: h("p", { class: "form__empty" }, "This report has no parameters."),
	);
	const formats = def.formats.length ? def.formats.map((f) => f.toUpperCase()).join(" and ") : "";
	const form = h(
		"form",
		{ class: "card form", id: formId, novalidate: true, "aria-labelledby": `${formId}-title` },
		h(
			"div",
			{ class: "card__head" },
			h("h2", { id: `${formId}-title` }, "Parameters"),
			formats ? h("span", { class: "card__hint" }, `Output: ${formats}`) : null,
		),
		fieldset,
		formError,
		h("div", { class: "form__actions" }, submit, progress),
	);

	const resultRegion = h("div", { class: "report-view__result" });
	root.append(form, resultRegion);

	for (const f of fields) {
		f.control.addEventListener("input", () => {
			clearError(f);
			syncPresets();
		});
	}
	syncPresets();

	const validate = (): boolean => {
		let firstInvalid: Field | null = null;
		const fail = (f: Field, message: string) => {
			setError(f, message);
			firstInvalid ??= f;
		};

		for (const f of fields) {
			clearError(f);
			const value = f.control.value.trim();
			if (!value) {
				// A date input reports "" for a partially typed date as well.
				if (f.def.required) fail(f, `${f.def.label} is required.`);
				else if (f.control instanceof HTMLInputElement && f.control.validity.badInput) fail(f, "Enter a complete, valid value.");
				continue;
			}
			if (f.def.type === "date" && !parseIsoDate(value)) fail(f, "Enter a valid date.");
			if (f.def.type === "number" && !Number.isFinite(Number(value))) fail(f, "Enter a valid number.");
		}

		if (range) {
			const from = byName.get(range.from)!;
			const to = byName.get(range.to)!;
			const a = parseIsoDate(from.control.value);
			const b = parseIsoDate(to.control.value);
			if (a && b && a > b) fail(to, `${to.def.label} must be on or after ${from.def.label}.`);
		}

		focusElement((firstInvalid as Field | null)?.control, true);
		return !firstInvalid;
	};

	let busy = false;
	const setBusy = (next: boolean) => {
		busy = next;
		// Controls are disabled, but the submit button keeps focus (aria-disabled) while working.
		for (const f of fields) f.control.disabled = next;
		for (const { button } of presetButtons) button.disabled = next;
		submit.classList.toggle("is-loading", next);
		submit.setAttribute("aria-disabled", String(next));
		submitLabel.textContent = next ? "Generating…" : "Generate report";
		progress.textContent = next ? "Retrieving data — this can take a few seconds." : "";
	};

	form.addEventListener("submit", async (event) => {
		event.preventDefault();
		if (busy || !validate()) return;

		const params: Record<string, string> = {};
		for (const f of fields) {
			const value = f.control.value.trim();
			if (value) params[f.def.name] = value;
		}

		formError.hidden = true;
		setBusy(true);
		try {
			const report = await generateReport(def.id, params);
			resultRegion.replaceChildren(createResultCard(report, { variant: "generated", definition: def, previewOpen: !window.matchMedia("(min-width: 1180px)").matches }));
			toast("Report generated");
			callbacks.onGenerated(report);
			// Only if this report is still the one on screen (the user may have moved on).
			if (resultRegion.isConnected && !resultRegion.closest("[hidden]")) scrollToElement(resultRegion);
		} catch (err) {
			const message = err instanceof ApiError ? err.message : "Something went wrong while generating the report.";
			formError.replaceChildren(
				icon("alert", 18),
				h("div", null, h("strong", null, "The report could not be generated. "), message),
			);
			formError.hidden = false;
		} finally {
			setBusy(false);
		}
	});

	return root;
}

function buildField(def: ParamDef, formId: string): Field {
	const id = `${formId}-${def.name}`;
	const describedBy: string[] = [];
	let control: Control;

	if (def.type === "select") {
		control = h(
			"select",
			{ id, name: def.name, class: "input" },
			h("option", { value: "" }, def.required ? "Select…" : "Any"),
			...(def.options ?? []).map((o) => h("option", { value: o.value }, o.label)),
		);
	} else {
		const type = def.type === "date" || def.type === "number" ? def.type : "text";
		control = h("input", {
			id,
			name: def.name,
			class: "input",
			type,
			autocomplete: "off",
			step: type === "number" ? "any" : null,
			// Keeps the native picker to four-digit years.
			max: type === "date" ? "9999-12-31" : null,
		});
	}
	if (def.required) control.setAttribute("aria-required", "true");

	const hint = def.description ? h("p", { class: "field__hint", id: `${id}-hint` }, def.description) : null;
	if (hint) describedBy.push(hint.id);
	const error = h("p", { class: "field__error", id: `${id}-error`, hidden: true });
	describedBy.push(error.id);
	control.setAttribute("aria-describedby", describedBy.join(" "));

	const wrap = h(
		"div",
		{ class: "field" },
		h("label", { class: "field__label", for: id }, def.label, def.required ? null : h("span", { class: "field__optional" }, " (optional)")),
		control,
		hint,
		error,
	);
	return { def, control, error, wrap };
}

function setError(field: Field, message: string): void {
	field.error.replaceChildren(icon("alert", 14), message);
	field.error.hidden = false;
	field.control.setAttribute("aria-invalid", "true");
	field.wrap.classList.add("has-error");
}

function clearError(field: Field): void {
	if (field.error.hidden) return;
	field.error.hidden = true;
	field.error.replaceChildren();
	field.control.removeAttribute("aria-invalid");
	field.wrap.classList.remove("has-error");
}
