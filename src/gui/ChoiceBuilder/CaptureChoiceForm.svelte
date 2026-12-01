<script lang="ts">
import type { App } from "obsidian";
import type { ChoiceBuilderPlugin } from "../../types/pluginContext";
import type ICaptureChoice from "../../types/choices/ICaptureChoice";
import { validateTemplatePath } from "./validateTemplatePath";
import { FormatSyntaxSuggester } from "../suggesters/formatSyntaxSuggester";
import SettingItem from "../components/SettingItem.svelte";
import SettingGroup from "../components/SettingGroup.svelte";
import Toggle from "../components/Toggle.svelte";
import Dropdown from "../components/Dropdown.svelte";
import ValidatedInput from "./components/ValidatedInput.svelte";
import LabeledField from "./components/LabeledField.svelte";
import FormatPreviewField from "./components/FormatPreviewField.svelte";
import FormatTokenHint from "./components/FormatTokenHint.svelte";
import AppendLinkSetting from "./components/AppendLinkSetting.svelte";
import FileOpeningSetting from "./components/FileOpeningSetting.svelte";
import OnePageOverrideSetting from "./components/OnePageOverrideSetting.svelte";
import DateOriginSetting from "./components/DateOriginSetting.svelte";
import CommandPaletteSetting from "./components/CommandPaletteSetting.svelte";
import CaptureTargetSetting from "./components/CaptureTargetSetting.svelte";
import WritePositionSetting from "./components/WritePositionSetting.svelte";
import ChoiceIconSetting from "./components/ChoiceIconSetting.svelte";
import { t } from "src/i18n";

/**
 * Every conditional row (capture target, create-if-missing, write position and
 * insert-after/before fields, append link, file opening) is an {#if} over the
 * $state choice proxy, so toggling a control updates in place.
 */
let {
	choice = $bindable(),
	app,
	plugin,
}: {
	choice: ICaptureChoice;
	app: App;
	plugin: ChoiceBuilderPlugin;
} = $props();

const templateFilePaths = $derived(
	plugin.getTemplateFiles().map((f) => f.path),
);
const formatSuggestContext = $derived(choice.propertyCapture ? "propertyValue" : "noteContent");
const formatSuggesters = $derived.by(() => {
	const context = formatSuggestContext;
	return [
	(el: HTMLInputElement | HTMLTextAreaElement) =>
		new FormatSyntaxSuggester(app, el, plugin, context),
	];
});

// An empty format captures {{VALUE}} on its own; `enabled` just mirrors whether
// there is text, so choices saved with the old toggle keep working.
const captureFormat = $derived(choice.format.enabled ? choice.format.format : "");

const selectionOptions = [
	{ value: "", label: t("Follow global setting") },
	{ value: "enabled", label: t("Use selection") },
	{ value: "disabled", label: t("Ignore selection") },
];
const selectionOverride = $derived(
	typeof choice.useSelectionAsCaptureValue === "boolean"
		? choice.useSelectionAsCaptureValue
			? "enabled"
			: "disabled"
		: "",
);

function onSelectionChange(value: string) {
	if (value === "") {
		choice.useSelectionAsCaptureValue = undefined;
		return;
	}
	choice.useSelectionAsCaptureValue = value === "enabled";
}

function onTemplaterAfterCaptureChange(value: boolean) {
	if (!choice.templater) choice.templater = {};
	choice.templater.afterCapture = value ? "wholeFile" : "none";
}
</script>

<SettingGroup heading={t("Location")}>
	<CaptureTargetSetting bind:choice {app} {plugin} />

	{#if !choice.captureToActiveFile}
		<SettingItem name={t("Create file if it doesn't exist")}>
			{#snippet control()}
				<Toggle bind:checked={choice.createFileIfItDoesntExist.enabled} />
			{/snippet}
		</SettingItem>

		{#if choice.createFileIfItDoesntExist.enabled}
			<LabeledField
				name={t("Create file with a template")}
				desc={t("Path to the template QuickAdd applies to the new file.")}
				bodyVisible={choice.createFileIfItDoesntExist.createWithTemplate}
			>
				{#snippet control()}
					<Toggle
						bind:checked={choice.createFileIfItDoesntExist.createWithTemplate}
					/>
				{/snippet}
				{#snippet children(id)}
					<ValidatedInput
						{id}
						value={choice.createFileIfItDoesntExist.template}
						placeholder={t("Template path")}
						{app}
						suggestions={templateFilePaths}
						maxSuggestions={50}
						validator={(raw) => validateTemplatePath(app, raw)}
						onChange={(value) =>
							(choice.createFileIfItDoesntExist.template = value.trim())}
					/>
				{/snippet}
			</LabeledField>
		{/if}
	{/if}
</SettingGroup>

<SettingGroup heading={t("Position")}>
	<WritePositionSetting bind:choice {app} {plugin} />
</SettingGroup>

<SettingGroup heading={t("Linking")}>
	<AppendLinkSetting bind:appendLink={choice.appendLink} fileLabel={t("captured")} {app} />
	<SettingItem
		name={t("Copy link to clipboard")}
		desc={t("Copy a link to the captured file after the Capture choice runs.")}
	>
		{#snippet control()}
			<Toggle
				checked={choice.copyLinkToClipboard ?? false}
				onchange={(value) => (choice.copyLinkToClipboard = value)}
			/>
		{/snippet}
	</SettingItem>
</SettingGroup>

<SettingGroup heading={t("Content")}>
	{#if !choice.propertyCapture}
	<SettingItem name={t("Task")} desc={t("Formats the value as a task.")}>
		{#snippet control()}
			<Toggle bind:checked={choice.task} />
		{/snippet}
	</SettingItem>
	<SettingItem name={t("One entry per line")} desc={t("Writes the format once for each line of {{VALUE}}.")}>
		{#snippet control()}
			<Toggle
				checked={choice.eachLine ?? false}
				onchange={(value) => (choice.eachLine = value)}
			/>
		{/snippet}
	</SettingItem>
	{/if}

	<LabeledField
		name={t("Capture format")}
		desc={t("Leave empty to capture {{VALUE}} on its own - what you type at the prompt, or the current selection.")}
	>
		{#snippet children(id)}
			{#key formatSuggestContext}
				<ValidatedInput
					{id}
					inputKind="textarea"
					bind:value={
						() => captureFormat,
						(value) => (choice.format = { enabled: value.trim() !== "", format: value })
					}
					placeholder={choice.propertyCapture?.action === "addToList" ? t("One item per line") : "{{VALUE}}"}
					makeSuggesters={formatSuggesters}
				/>
			{/key}
			<FormatTokenHint value={captureFormat} />
			<FormatPreviewField value={captureFormat} {app} {plugin} />
		{/snippet}
	</LabeledField>
</SettingGroup>

<SettingGroup heading={t("Behavior")}>
	{#if !choice.captureToActiveFile}
		<SettingItem name={t("Open")} desc={t("Open the captured file.")}>
			{#snippet control()}
				<Toggle bind:checked={choice.openFile} />
			{/snippet}
		</SettingItem>
		{#if choice.openFile}
			<FileOpeningSetting bind:fileOpening={choice.fileOpening} contextLabel={t("captured")} />
		{/if}
	{/if}

	<SettingItem
		name={t("Use editor selection as default value")}
		desc={t("Controls whether this Capture uses the current editor selection as {{VALUE}}. Does not affect {{SELECTED}}.")}
	>
		{#snippet control()}
			<Dropdown
				value={selectionOverride}
				options={selectionOptions}
				onchange={onSelectionChange}
			/>
		{/snippet}
	</SettingItem>

	<!-- Deprecated: shown only to choices that already have it on, so they can
	     turn it off. -->
	{#if !choice.propertyCapture && choice.templater?.afterCapture === "wholeFile"}
	<SettingItem
		name={t("Run Templater on entire destination file after capture (deprecated)")}
		desc={t("Will be removed in a future release. QuickAdd already runs Templater in what it captures. This also runs every <% %> elsewhere in the destination file, including inside code blocks.")}
	>
		{#snippet control()}
			<Toggle
				checked={choice.templater?.afterCapture === "wholeFile"}
				onchange={onTemplaterAfterCaptureChange}
			/>
		{/snippet}
	</SettingItem>
	{/if}

	<DateOriginSetting bind:dateOrigin={choice.dateOrigin} />

	<OnePageOverrideSetting bind:onePageInput={choice.onePageInput} />

	<CommandPaletteSetting
		bind:command={choice.command}
		bind:pickDayCommand={choice.pickDayCommand}
		name={choice.name}
		dateOrigin={choice.dateOrigin}
	/>

	<ChoiceIconSetting bind:icon={choice.icon} type={choice.type} {app} />
</SettingGroup>
